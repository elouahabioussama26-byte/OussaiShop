#!/usr/bin/env bash
# Orchestrate the daily OussaiShop recommendation pipeline on the Ubuntu host.
# Run: ./scripts/run-full-pipeline.sh [YYYY-MM-DD]
# Test without rerunning Pig: SKIP_PIG=1 ./scripts/run-full-pipeline.sh YYYY-MM-DD

set -Eeuo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HADOOP_CONTAINER="${HADOOP_CONTAINER:-hadoop-cluster}"
PIPELINE_HOME="${PIPELINE_HOME:-/OussaiShop_Pig}"
SPARK_HOME_IN_CONTAINER="${SPARK_HOME_IN_CONTAINER:-/usr/local/spark-2.4.3-bin-without-hadoop-scala-2.12}"
HADOOP_HOME_IN_CONTAINER="${HADOOP_HOME_IN_CONTAINER:-/usr/local/hadoop-2.9.2}"
MONGODB_URI="${MONGODB_URI:-mongodb://127.0.0.1:27017}"
MONGODB_DB="${MONGODB_DB:-oussaishop}"
TOP_N="${TOP_N:-10}"
RUN_DATE="${1:-$(date -u -d 'yesterday' +%F)}"
SKIP_PIG="${SKIP_PIG:-0}"

if [[ ! "$RUN_DATE" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
  echo "ERROR: RUN_DATE must have format YYYY-MM-DD."
  exit 2
fi

command -v docker >/dev/null 2>&1 || { echo "ERROR: docker is not in PATH."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "ERROR: node is not in PATH."; exit 1; }
command -v flock >/dev/null 2>&1 || { echo "ERROR: flock is not installed."; exit 1; }

LOG_DIR="$PROJECT_ROOT/logs/recommendations"
mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/pipeline_${RUN_DATE}.log"
exec >>"$LOG_FILE" 2>&1

exec 9>"$LOG_DIR/pipeline.lock"
if ! flock -n 9; then
  echo "[$(date -Is)] Another OussaiShop pipeline is already running; exiting."
  exit 0
fi

log() {
  echo "[$(date -Is)] $*"
}

fail() {
  local code=$?
  log "ERROR: Pipeline failed at line $LINENO (exit=$code)."
  exit "$code"
}
trap fail ERR

log "========== OUSSAISHOP FULL PIPELINE =========="
log "RUN_DATE=$RUN_DATE"
log "SKIP_PIG=$SKIP_PIG"

docker inspect "$HADOOP_CONTAINER" >/dev/null

if [[ "$SKIP_PIG" != "1" ]]; then
  log "[1/4] Running Pig clean pipeline inside $HADOOP_CONTAINER ..."
  docker exec \
    -e "EVENT_DATE=$RUN_DATE" \
    "$HADOOP_CONTAINER" \
    bash -lc "set -Eeuo pipefail; cd '$PIPELINE_HOME'; ./run_daily_pipeline.sh"
else
  log "[1/4] Pig skipped by SKIP_PIG=1."
fi

CLEAN_SUCCESS="/data/shop/interactions/clean/event_date=$RUN_DATE/_SUCCESS"
log "Checking clean HDFS partition: $CLEAN_SUCCESS"
docker exec "$HADOOP_CONTAINER" hdfs dfs -test -e "$CLEAN_SUCCESS"

log "[2/4] Running Spark Feature Engineering and ALS ..."
docker exec \
  -e "EVENT_DATE=$RUN_DATE" \
  -e "TOP_N=$TOP_N" \
  -e "SPARK_HOME=$SPARK_HOME_IN_CONTAINER" \
  -e "HADOOP_HOME=$HADOOP_HOME_IN_CONTAINER" \
  "$HADOOP_CONTAINER" \
  bash -lc '
    set -Eeuo pipefail

    export SPARK_HOME="${SPARK_HOME:-/usr/local/spark-2.4.3-bin-without-hadoop-scala-2.12}"
    export HADOOP_HOME="${HADOOP_HOME:-/usr/local/hadoop-2.9.2}"
    export HADOOP_CONF_DIR="$HADOOP_HOME/etc/hadoop"
    export PATH="$SPARK_HOME/bin:$HADOOP_HOME/bin:$PATH"

    export SPARK_DIST_CLASSPATH="$("$HADOOP_HOME/bin/hadoop" classpath)"

    PY4J_ZIP="$(find "$SPARK_HOME/python/lib" -maxdepth 1 -name "py4j-*.zip" -print -quit)"
    if [[ ! -f "$SPARK_HOME/python/lib/pyspark.zip" || -z "$PY4J_ZIP" ]]; then
      echo "ERROR: PySpark zip or Py4J zip not found under $SPARK_HOME/python/lib"
      exit 1
    fi

    export PYTHONPATH="$SPARK_HOME/python/lib/pyspark.zip:$PY4J_ZIP:$SPARK_HOME/python${PYTHONPATH:+:$PYTHONPATH}"
    export PYSPARK_PYTHON=/usr/bin/python3
    export PYSPARK_DRIVER_PYTHON=/usr/bin/python3
    export PYTHONIOENCODING=utf-8
    export LANG=C.UTF-8
    export LC_ALL=C.UTF-8

    cd /OussaiShop_Pig/spark_recommendation

    export CLEAN_INPUT="hdfs:///data/shop/interactions/clean/event_date=*/part-*"
    export FEATURES_ROOT="hdfs:///data/shop/recommendations/features"
    export RECOMMENDATIONS_ROOT="hdfs:///data/shop/recommendations"

    echo "[2a] Feature Engineering"
    spark-submit --master "local[2]" feature_engineering.py "$EVENT_DATE"

    FEATURE_SUCCESS="/data/shop/recommendations/features/run_date=$EVENT_DATE/interactions/_SUCCESS"
    hdfs dfs -test -e "$FEATURE_SUCCESS"

    echo "[2b] ALS training and Top-N generation"
    spark-submit --master "local[2]" train_als.py "$EVENT_DATE" "$TOP_N"

    RESULT_SUCCESS="/data/shop/recommendations/run_date=$EVENT_DATE/results/_SUCCESS"
    hdfs dfs -test -e "$RESULT_SUCCESS"

    MODEL_PATH="/data/shop/recommendations/run_date=$EVENT_DATE/als_model"
    hdfs dfs -test -d "$MODEL_PATH"

    echo "SPARK RECOMMENDATIONS READY"
  '

log "[3/4] Publishing HDFS JSON recommendations to MongoDB ..."
HDFS_RESULTS="/data/shop/recommendations/run_date=$RUN_DATE/results"
docker exec "$HADOOP_CONTAINER" \
  hdfs dfs -cat "$HDFS_RESULTS/part-*.json" \
  | MONGODB_URI="$MONGODB_URI" \
    MONGODB_DB="$MONGODB_DB" \
    node "$PROJECT_ROOT/scripts/publish-recommendations.mjs" "$RUN_DATE"

log "[4/4] Verifying MongoDB publication ..."
MONGODB_URI="$MONGODB_URI" MONGODB_DB="$MONGODB_DB" node --input-type=module -e '
  import { MongoClient } from "mongodb";
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB);
    const count = await db.collection("user_recommendations").countDocuments({
      runDate: process.argv[1]
    });
    console.log("MongoDB documents for run:", count);
    if (count < 1) process.exitCode = 1;
  } finally {
    await client.close();
  }
' "$RUN_DATE"

log "========== OUSSAISHOP PIPELINE COMPLETED SUCCESSFULLY =========="
log "HDFS clean: /data/shop/interactions/clean/event_date=$RUN_DATE"
log "HDFS recommendations: /data/shop/recommendations/run_date=$RUN_DATE/results"
log "MongoDB: $MONGODB_DB.user_recommendations"
