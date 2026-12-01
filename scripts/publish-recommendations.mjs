import { MongoClient } from "mongodb";
import readline from "node:readline";

const runDate = process.argv[2] ?? "";

if (!/^\d{4}-\d{2}-\d{2}$/.test(runDate)) {
  console.error("Usage: node scripts/publish-recommendations.mjs YYYY-MM-DD");
  process.exit(2);
}

const mongoUri =
  process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017";
const databaseName = process.env.MONGODB_DB?.trim() || "oussaishop";

const byUser = new Map();
let lineNumber = 0;

const input = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

for await (const line of input) {
  lineNumber += 1;
  const trimmed = line.trim();
  if (!trimmed) continue;

  let row;
  try {
    row = JSON.parse(trimmed);
  } catch {
    throw new Error("Invalid JSON on input line " + lineNumber);
  }

  const userId = String(row.user_id ?? "").trim();
  const productId = String(row.product_id ?? "").trim();
  const score = Number(row.score);
  const rank = Number(row.recommendation_rank);
  const rowDate = String(row.run_date ?? runDate);
  const modelVersion = String(
    row.model_version ?? "OussaiShop-ALS-" + runDate,
  );

  if (!userId || !/^[a-f\d]{24}$/i.test(productId)) {
    throw new Error("Invalid user_id/product_id on input line " + lineNumber);
  }
  if (!Number.isFinite(score) || !Number.isInteger(rank) || rank < 1) {
    throw new Error("Invalid score/rank on input line " + lineNumber);
  }
  if (rowDate !== runDate) {
    throw new Error(
      "run_date mismatch on line " + lineNumber + ": expected " +
      runDate + ", received " + rowDate,
    );
  }

  let userRun = byUser.get(userId);
  if (!userRun) {
    userRun = { userId, runDate, modelVersion, recommendations: [] };
    byUser.set(userId, userRun);
  }

  if (!userRun.recommendations.some((item) => item.productId === productId)) {
    userRun.recommendations.push({
      productId,
      score,
      rank,
    });
  }
}

if (byUser.size === 0) {
  throw new Error(
    "No recommendation rows received. MongoDB was not modified.",
  );
}

const generatedAt = new Date();
const operations = [...byUser.values()].map((userRun) => {
  userRun.recommendations.sort((a, b) => a.rank - b.rank);
  return {
    updateOne: {
      filter: { userId: userRun.userId, runDate },
      update: {
        $set: {
          userId: userRun.userId,
          runDate,
          modelVersion: userRun.modelVersion,
          generatedAt,
          recommendations: userRun.recommendations,
        },
      },
      upsert: true,
    },
  };
});

const client = new MongoClient(mongoUri, {
  serverSelectionTimeoutMS: 8000,
});

try {
  await client.connect();
  const db = client.db(databaseName);
  const collection = db.collection("user_recommendations");

  await collection.createIndex(
    { userId: 1, runDate: 1 },
    { unique: true, name: "user_recommendations_user_run_unique" },
  );

  const result = await collection.bulkWrite(operations, { ordered: false });

  console.log("RECOMMENDATIONS PUBLISHED SUCCESSFULLY");
  console.log("Database:", databaseName);
  console.log("Collection: user_recommendations");
  console.log("Run date:", runDate);
  console.log("Users:", byUser.size);
  console.log("Recommendation rows:", [...byUser.values()].reduce(
    (total, item) => total + item.recommendations.length,
    0,
  ));
  console.log("Upserted:", result.upsertedCount);
  console.log("Modified:", result.modifiedCount);
} finally {
  await client.close();
}
