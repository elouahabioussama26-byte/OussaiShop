import "dotenv/config";
import { MongoClient, type Db } from "mongodb";
import { demoProducts } from "./demo-products";

const mongoUri =
  process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017";
const databaseName = process.env.MONGODB_DB?.trim() || "oussaishop";

type MongoRuntime = typeof globalThis & {
  __oussaiMongoClient__?: MongoClient;
  __oussaiMongoConnection__?: Promise<Db>;
  __oussaiShopSetup__?: Promise<void>;
};

const runtime = globalThis as MongoRuntime;

export const mongoClient =
  runtime.__oussaiMongoClient__ ??
  (runtime.__oussaiMongoClient__ = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 10,
  }));

export const mongoDb = mongoClient.db(databaseName);

async function prepareShopCollections(db: Db): Promise<void> {
  await Promise.all([
    db.collection("products").createIndex(
      { seedKey: 1 },
      { name: "products_seedKey_unique", unique: true, sparse: true },
    ),
    db.collection("products").createIndex(
      { isActive: 1, category: 1, createdAt: -1 },
      { name: "products_catalog_idx" },
    ),
    db.collection("wishlists").createIndex(
      { userId: 1, productId: 1 },
      { name: "wishlists_user_product_unique", unique: true },
    ),
    db.collection("cart_items").createIndex(
      { userId: 1, productId: 1 },
      { name: "cart_user_product_unique", unique: true },
    ),
    db.collection("reviews").createIndex(
      { userId: 1, productId: 1 },
      { name: "reviews_user_product_unique", unique: true },
    ),
    db.collection("reviews").createIndex(
      { productId: 1, createdAt: -1 },
      { name: "reviews_product_created_idx" },
    ),
    db.collection("product_views").createIndex(
      { userId: 1, productId: 1, bucket: 1 },
      { name: "views_user_product_bucket_unique", unique: true },
    ),
    db.collection("product_views").createIndex(
      { viewedAt: 1 },
      { name: "views_ttl_idx", expireAfterSeconds: 120 },
    ),
    db.collection("interaction_events").createIndex(
      { event_id: 1 },
      { name: "interaction_event_id_unique", unique: true },
    ),
    db.collection("interaction_events").createIndex(
      { event_type: 1, event_timestamp: -1 },
      { name: "interaction_type_time_idx" },
    ),
    db.collection("interaction_events").createIndex(
      { product_id: 1, event_timestamp: -1 },
      { name: "interaction_product_time_idx" },
    ),
    db.collection("interaction_events").createIndex(
      { user_id: 1, event_type: 1, event_timestamp: -1 },
      { name: "interaction_user_type_time_idx" },
    ),
    db.collection("interaction_events").createIndex(
      { "nifi.status": 1, "projection.status": 1, event_timestamp: 1 },
      { name: "interaction_nifi_outbox_idx" },
    ),
    db.collection("user_recommendations").createIndex(
      { userId: 1, runDate: 1 },
      { name: "user_recommendations_user_run_unique", unique: true },
    ),
  ]);

  const products = db.collection("products");
  const now = new Date();

  // Deterministic demo catalogue: 50 products per category, keyed for safe upserts.
  await products.bulkWrite(
    demoProducts.map((item) => ({
      updateOne: {
        filter: { seedKey: item.seedKey },
        update: {
          $setOnInsert: {
            ...item,
            createdBy: "catalog-seed",
            views: 0,
            createdAt: now,
            updatedAt: now,
            isActive: true,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}

/**
 * One MongoClient per process. The promise is shared across server requests and
 * Vite HMR reloads; a failed connection/setup is cleared so a later request can
 * retry instead of inheriting a permanently rejected promise.
 */
export async function getMongoDb(): Promise<Db> {
  runtime.__oussaiMongoConnection__ ??= mongoClient
    .connect()
    .then(() => mongoDb)
    .catch((error: unknown) => {
      runtime.__oussaiMongoConnection__ = undefined;
      throw error;
    });

  const db = await runtime.__oussaiMongoConnection__;
  runtime.__oussaiShopSetup__ ??= prepareShopCollections(db).catch(
    (error: unknown) => {
      runtime.__oussaiShopSetup__ = undefined;
      throw error;
    },
  );
  await runtime.__oussaiShopSetup__;
  return db;
}
