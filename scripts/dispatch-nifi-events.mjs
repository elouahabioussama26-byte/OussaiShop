import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

type StoredInteractionEvent = {
  _id: ObjectId;
  event_id: string;
  schema_version: number;
  event_type: string;
  event_timestamp: Date;
  user_id: string;
  product_id: ObjectId;
  product: {
    name: string;
    brand: string;
    category: string;
    price_cents: number;
  };
  properties: Record<string, unknown>;
};

const mongoUri =
  process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017";
const databaseName = process.env.MONGODB_DB?.trim() || "oussaishop";
const endpoint = process.env.NIFI_INGEST_URL?.trim();

if (!endpoint) {
  console.error(
    "[nifi] NIFI_INGEST_URL is not configured. Set it to the ListenHTTP URL first.",
  );
  process.exit(1);
}

const parsedLimit = Number.parseInt(process.env.NIFI_BATCH_SIZE ?? "100", 10);
const batchSize =
  Number.isFinite(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, 1000)
    : 100;

const client = new MongoClient(mongoUri, {
  serverSelectionTimeoutMS: 5000,
  maxPoolSize: 2,
});

function toNifiPayload(event: StoredInteractionEvent) {
  return {
    event_id: event.event_id,
    schema_version: event.schema_version,
    event_type: event.event_type,
    event_timestamp: event.event_timestamp.toISOString(),
    user_id: event.user_id,
    product_id: event.product_id.toHexString(),
    product: event.product,
    properties: event.properties,
  };
}

async function main() {
  await client.connect();
  const db = client.db(databaseName);
  const events = db.collection<StoredInteractionEvent>("interaction_events");

  const pending = await events
    .find({
      "projection.status": "processed",
      "nifi.status": "pending",
    })
    .sort({ event_timestamp: 1, event_id: 1 })
    .limit(batchSize)
    .toArray();

  let sent = 0;
  let failed = 0;

  for (const event of pending) {
    await events.updateOne(
      { _id: event._id },
      {
        $inc: { "nifi.attempts": 1 },
        $set: { "nifi.last_attempt_at": new Date() },
      },
    );

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toNifiPayload(event)),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        throw new Error("NiFi returned HTTP " + response.status);
      }

      await events.updateOne(
        { _id: event._id },
        {
          $set: {
            "nifi.status": "sent",
            "nifi.sent_at": new Date(),
          },
          $unset: { "nifi.last_error": "" },
        },
      );
      sent += 1;
    } catch (error) {
      const message =
        error instanceof Error ? error.message.slice(0, 500) : "Unknown error";
      await events.updateOne(
        { _id: event._id },
        { $set: { "nifi.status": "pending", "nifi.last_error": message } },
      );
      failed += 1;
      console.error("[nifi] delivery failed for", event.event_id, message);
    }
  }

  console.log(
    "[nifi] checked " + pending.length + " event(s): " + sent +
      " delivered, " + failed + " still pending.",
  );
}

main()
  .catch((error: unknown) => {
    console.error("[nifi] dispatcher failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.close();
  });
