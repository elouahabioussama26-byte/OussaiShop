import "dotenv/config";
import { MongoClient, type Db } from "mongodb";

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

const starterProducts = [
  {
    seedKey: "run-aero-2",
    name: "Run Aero 2",
    brand: "Oussai Sport",
    category: "Sport",
    priceCents: 8990,
    description:
      "Chaussure de running légère, semelle amortie pour les sorties quotidiennes sur route.",
    hue: "forest",
    stock: 40,
  },
  {
    seedKey: "sac-trail-20l",
    name: "Sac Trail 20 L",
    brand: "Oussai Outdoor",
    category: "Sport",
    priceCents: 5490,
    description:
      "Sac à dos respirant, poche hydratation et sangles réglables pour les randonnées courtes.",
    hue: "sand",
    stock: 28,
  },
  {
    seedKey: "montre-pulse",
    name: "Montre Pulse",
    brand: "Oussai Tech",
    category: "Électronique",
    priceCents: 12900,
    description:
      "Montre cardio avec suivi de pas, sommeil et notifications discrètes.",
    hue: "ink",
    stock: 18,
  },
  {
    seedKey: "tapis-studio",
    name: "Tapis Studio",
    brand: "Oussai Home",
    category: "Maison",
    priceCents: 2490,
    description:
      "Tapis de yoga antidérapant, 5 mm, facile à rouler après la séance.",
    hue: "clay",
    stock: 50,
  },
  {
    seedKey: "casque-atelier",
    name: "Casque Atelier",
    brand: "Oussai Audio",
    category: "Électronique",
    priceCents: 7900,
    description:
      "Casque circum-aural fermé, son équilibré pour le travail et la musique.",
    hue: "forest",
    stock: 22,
  },
  {
    seedKey: "lampe-bureau-nord",
    name: "Lampe Bureau Nord",
    brand: "Oussai Home",
    category: "Maison",
    priceCents: 3900,
    description:
      "Lampe orientable à lumière chaude, base lestée, idéale pour un bureau calme.",
    hue: "sand",
    stock: 30,
  },
  {
    seedKey: "coupe-vent-cote",
    name: "Coupe-vent Côte",
    brand: "Oussai Mode",
    category: "Mode",
    priceCents: 6900,
    description:
      "Veste légère déperlante, coupe droite, se range dans sa poche.",
    hue: "ink",
    stock: 26,
  },
  {
    seedKey: "ballon-match",
    name: "Ballon Match",
    brand: "Oussai Sport",
    category: "Sport",
    priceCents: 1990,
    description:
      "Ballon taille 5, coutures renforcées, pour terrain synthétique ou gazon.",
    hue: "clay",
    stock: 60,
  },
  {
    seedKey: "gourde-isotherme",
    name: "Gourde Isotherme",
    brand: "Oussai Outdoor",
    category: "Sport",
    priceCents: 1890,
    description:
      "Bouteille 750 ml, garde le froid 12 h. Bouchon anti-fuite.",
    hue: "forest",
    stock: 70,
  },
  {
    seedKey: "enceinte-pocket",
    name: "Enceinte Pocket",
    brand: "Oussai Audio",
    category: "Électronique",
    priceCents: 4590,
    description:
      "Enceinte compacte, autonomie 10 h, résistante aux éclaboussures.",
    hue: "ink",
    stock: 24,
  },
  {
    seedKey: "derby-ville",
    name: "Derby Ville",
    brand: "Oussai Mode",
    category: "Mode",
    priceCents: 9900,
    description:
      "Chaussure de ville en cuir lisse, semelle souple pour la marche urbaine.",
    hue: "sand",
    stock: 16,
  },
  {
    seedKey: "halteres-2x4kg",
    name: "Haltères 2 × 4 kg",
    brand: "Oussai Home",
    category: "Maison",
    priceCents: 3290,
    description:
      "Paire d'haltères compacts, poignée antiglisse, pour un entraînement à la maison.",
    hue: "clay",
    stock: 34,
  },
] as const;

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
  ]);

  const products = db.collection("products");
  for (const item of starterProducts) {
    const now = new Date();
    await products.updateOne(
      { seedKey: item.seedKey },
      {
        $setOnInsert: {
          ...item,
          createdBy: "catalog-seed",
          isActive: true,
          views: 0,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
  }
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
