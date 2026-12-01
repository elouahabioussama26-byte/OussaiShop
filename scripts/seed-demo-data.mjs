#!/usr/bin/env node
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { MongoClient, ObjectId } from "mongodb";
import { demoProducts } from "../src/lib/demo-products.ts";

const DATABASE_NAME = process.env.MONGODB_DB?.trim() || "oussaishop";
const MONGO_URI = process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017";
const AUTH_URL = (
  process.env.DEMO_USERS_AUTH_URL?.trim() ||
  process.env.ADMIN_SEED_AUTH_URL?.trim() ||
  "http://127.0.0.1:8080"
).replace(/\/+$/, "");
const DEMO_PASSWORD = process.env.DEMO_USERS_PASSWORD ?? "";
const APPLY = process.argv.includes("--apply");

const CATEGORIES = ["Sport", "Maison", "Électronique", "Mode"];
const COLLECTIONS_TO_CLEAR = [
  "products",
  "interaction_events",
  "wishlists",
  "cart_items",
  "reviews",
  "product_views",
];

const DEMO_USERS = Array.from({ length: 10 }, (_, index) => ({
  name: `Client Démo ${String(index + 1).padStart(2, "0")}`,
  email: `client${String(index + 1).padStart(2, "0")}@oussai-demo.test`,
  preference: [0, 0, 1, 1, 2, 2, 3, 3, 0, 1][index],
  secondary: [2, 1, 3, 2, 0, 3, 1, 0, 3, 2][index],
}));

function assertCatalog() {
  if (demoProducts.length !== 400) {
    throw new Error(`Le catalogue source doit contenir 400 produits (reçu: ${demoProducts.length}).`);
  }
  for (const category of CATEGORIES) {
    const count = demoProducts.filter((product) => product.category === category).length;
    if (count !== 100) {
      throw new Error(`La catégorie ${category} doit contenir 100 produits (reçu: ${count}).`);
    }
  }
  if (new Set(demoProducts.map((product) => product.seedKey)).size !== 400) {
    throw new Error("Les seedKey doivent être uniques.");
  }
}

function idFromUser(user) {
  const id = user?.id ?? user?._id;
  if (typeof id === "string" && id.length > 0) return id;
  if (id && typeof id.toHexString === "function") return id.toHexString();
  return null;
}

async function authRequest(endpoint, body) {
  const response = await fetch(`${AUTH_URL}/api/auth/${endpoint}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: AUTH_URL,
      referer: `${AUTH_URL}/register`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    // Include the HTTP status in the error below, never log a password.
  }

  if (!response.ok) {
    const reason = payload.message ?? payload.error ?? `HTTP ${response.status}`;
    throw new Error(`Better Auth ${endpoint}: ${reason}`);
  }
  return payload;
}

async function ensureDemoUsers(db) {
  const users = db.collection("user");
  const profiles = db.collection("profiles");
  const adminMarker = await db.collection("app_settings").findOne({ _id: "admin_account" });
  const ready = [];

  for (const demoUser of DEMO_USERS) {
    let stored = await users.findOne({ email: demoUser.email });
    let authResult;

    if (stored) {
      // These reserved demo accounts are dedicated to local testing. Unblock a
      // previous test account before verifying its password through Better Auth.
      await users.updateOne(
        { _id: stored._id },
        { $set: { banned: false }, $unset: { banReason: "" } },
      );
      // Verify the configured demo password rather than changing an existing account's password.
      authResult = await authRequest("sign-in/email", {
        email: demoUser.email,
        password: DEMO_PASSWORD,
      });
    } else {
      authResult = await authRequest("sign-up/email", {
        name: demoUser.name,
        email: demoUser.email,
        password: DEMO_PASSWORD,
      });
    }

    stored = await users.findOne({ email: demoUser.email });
    const userId =
      idFromUser(authResult.user) ??
      idFromUser(authResult.data?.user) ??
      idFromUser(stored);
    if (!userId || !stored) {
      throw new Error(`Compte créé/authentifié mais document MongoDB introuvable: ${demoUser.email}`);
    }
    if (adminMarker?.userId === userId) {
      throw new Error("Un compte de démonstration correspond au compte administrateur; arrêt de sécurité.");
    }

    // Make the named seed accounts usable for repeatable testing.
    await users.updateOne(
      { _id: stored._id },
      {
        $set: {
          name: demoUser.name,
          banned: false,
          updatedAt: new Date(),
        },
        $unset: { banReason: "" },
      },
    );

    const now = new Date();
    await profiles.updateOne(
      { _id: userId },
      {
        $set: {
          userId,
          email: demoUser.email,
          displayName: demoUser.name,
          role: "customer",
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );

    ready.push({ ...demoUser, id: userId });
    console.log(`[users] prêt: ${demoUser.email}`);
  }

  return ready;
}

function pickProducts(catalog, userIndex, count, offset) {
  return Array.from({ length: count }, (_, index) =>
    catalog[(userIndex * 11 + offset + index * 3) % catalog.length],
  );
}

function makeEvent({ eventType, user, product, timestamp, properties = {} }) {
  return {
    _id: new ObjectId(),
    event_id: randomUUID(),
    schema_version: 1,
    event_type: eventType,
    event_timestamp: timestamp,
    user_id: user.id,
    product_id: product._id,
    product: {
      name: product.name,
      brand: product.brand,
      category: product.category,
      price_cents: product.priceCents,
    },
    properties,
    projection: { status: "processed", processed_at: new Date() },
    // Leave delivery pending; the existing NiFi dispatcher can send these after NiFi is started.
    nifi: { status: "pending", attempts: 0 },
    createdAt: timestamp,
  };
}

function buildSyntheticInteractions(users, products) {
  const catalogs = new Map(
    CATEGORIES.map((category) => [
      category,
      products.filter((product) => product.category === category),
    ]),
  );
  const events = [];
  const wishlists = [];
  const carts = [];
  const reviews = [];
  const now = new Date();
  const comments = [
    "Très bonne qualité, conforme à la description.",
    "Produit pratique et finition soignée.",
    "Bon rapport qualité-prix.",
    "Je suis satisfait de cet achat.",
    "Article utile et agréable à utiliser.",
  ];

  users.forEach((user, userIndex) => {
    const primaryCategory = CATEGORIES[user.preference];
    const secondaryCategory = CATEGORIES[user.secondary];
    const otherCategory = CATEGORIES.find(
      (category) => category !== primaryCategory && category !== secondaryCategory,
    );
    const primary = catalogs.get(primaryCategory);
    const secondary = catalogs.get(secondaryCategory);
    const other = catalogs.get(otherCategory);
    let sequence = 0;

    const timestamp = () => {
      const daysAgo = (userIndex * 2 + sequence * 3) % 28;
      const minutesAgo = sequence * 17;
      sequence += 1;
      return new Date(now.getTime() - daysAgo * 86_400_000 - minutesAgo * 60_000);
    };

    // Browsing behavior: strongest interest in the preferred category.
    for (const product of pickProducts(primary, userIndex, 18, 0)) {
      events.push(makeEvent({
        eventType: "product_view",
        user,
        product,
        timestamp: timestamp(),
        properties: { source: "synthetic_seed", interest: "primary" },
      }));
    }
    for (const product of pickProducts(secondary, userIndex, 4, 8)) {
      events.push(makeEvent({
        eventType: "product_view",
        user,
        product,
        timestamp: timestamp(),
        properties: { source: "synthetic_seed", interest: "secondary" },
      }));
    }
    for (const product of pickProducts(other, userIndex, 2, 16)) {
      events.push(makeEvent({
        eventType: "product_view",
        user,
        product,
        timestamp: timestamp(),
        properties: { source: "synthetic_seed", interest: "discovery" },
      }));
    }

    for (const product of pickProducts(primary, userIndex, 4, 34)
      .concat(pickProducts(secondary, userIndex, 1, 28))) {
      const event = makeEvent({
        eventType: "wishlist_added",
        user,
        product,
        timestamp: timestamp(),
        properties: { action: "add", source: "synthetic_seed" },
      });
      events.push(event);
      wishlists.push({
        _id: new ObjectId(),
        userId: user.id,
        productId: product._id,
        isActive: true,
        createdAt: event.event_timestamp,
        updatedAt: event.event_timestamp,
        lastEventId: event.event_id,
      });
    }

    for (const [index, product] of pickProducts(primary, userIndex, 3, 48)
      .concat(pickProducts(secondary, userIndex, 1, 40)).entries()) {
      const quantity = 1 + ((userIndex + index) % 2);
      const event = makeEvent({
        eventType: "cart_item_added",
        user,
        product,
        timestamp: timestamp(),
        properties: { previous_qty: 0, quantity, source: "synthetic_seed" },
      });
      events.push(event);
      carts.push({
        _id: new ObjectId(),
        userId: user.id,
        productId: product._id,
        qty: quantity,
        createdAt: event.event_timestamp,
        updatedAt: event.event_timestamp,
        lastEventId: event.event_id,
      });
    }

    for (const [index, product] of pickProducts(primary, userIndex, 2, 62)
      .concat(pickProducts(secondary, userIndex, 1, 52)).entries()) {
      const rating = index === 1 ? 4 : 5;
      const comment = comments[(userIndex + index) % comments.length];
      const event = makeEvent({
        eventType: "review_created",
        user,
        product,
        timestamp: timestamp(),
        properties: { rating, comment, source: "synthetic_seed" },
      });
      events.push(event);
      reviews.push({
        _id: new ObjectId(),
        userId: user.id,
        productId: product._id,
        rating,
        comment,
        isDeleted: false,
        createdAt: event.event_timestamp,
        updatedAt: event.event_timestamp,
        lastEventId: event.event_id,
      });
    }
  });

  return { events, wishlists, carts, reviews };
}

async function main() {
  assertCatalog();
  if (DEMO_PASSWORD.length < 8) {
    throw new Error("Définissez DEMO_USERS_PASSWORD (8 caractères minimum) dans .env.docker ou via docker exec -e.");
  }

  console.log(`Base cible: ${DATABASE_NAME}`);
  console.log("Comptes de test: 10 comptes client, emails @oussai-demo.test");
  console.log("Catalogue: 400 produits (100 Sport, 100 Maison, 100 Électronique, 100 Mode)");
  console.log("Interactions synthétiques: 360 événements environ.");
  console.log("Collections qui seront vidées:", COLLECTIONS_TO_CLEAR.join(", "));
  console.log("Collections protégées: user, session, account, verification, profiles, app_settings.");
  console.log("Les documents seront supprimés avec deleteMany; les collections et index seront conservés.");

  if (!APPLY) {
    console.log("\nMode aperçu uniquement. Pour appliquer les changements, relancez avec --apply.");
    return;
  }

  const client = new MongoClient(MONGO_URI, {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 5,
  });

  try {
    await client.connect();
    const db = client.db(DATABASE_NAME);

    // Create/verify all 10 Better Auth accounts BEFORE deleting catalog data.
    const users = await ensureDemoUsers(db);

    const deleted = {};
    for (const name of COLLECTIONS_TO_CLEAR) {
      const result = await db.collection(name).deleteMany({});
      deleted[name] = result.deletedCount;
    }
    console.log("\n[cleanup] documents supprimés:", deleted);

    const now = new Date();
    const productDocs = demoProducts.map((product) => ({
      _id: new ObjectId(),
      ...product,
      createdBy: "catalog-seed",
      views: 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }));
    await db.collection("products").insertMany(productDocs, { ordered: true });
    console.log(`[products] ${productDocs.length} produits insérés.`);

    const seededProducts = productDocs;
    const { events, wishlists, carts, reviews } =
      buildSyntheticInteractions(users, seededProducts);

    if (events.length) {
      await db.collection("interaction_events").insertMany(events, { ordered: true });
    }
    if (wishlists.length) {
      await db.collection("wishlists").insertMany(wishlists, { ordered: true });
    }
    if (carts.length) {
      await db.collection("cart_items").insertMany(carts, { ordered: true });
    }
    if (reviews.length) {
      await db.collection("reviews").insertMany(reviews, { ordered: true });
    }

    console.log(`[interactions] ${events.length} événements insérés.`);
    console.log(`[projections] ${wishlists.length} favoris, ${carts.length} paniers, ${reviews.length} avis.`);
    console.log("\n=== IDENTIFIANTS DES 10 COMPTES DE TEST ===");
    for (const user of users) console.log(user.email);
    console.log(`Mot de passe commun: ${DEMO_PASSWORD}`);
    console.log("\nLe rôle de ces 10 comptes est customer. Le compte administrateur existant n'a pas été modifié.");
    console.log("Les événements gardent nifi.status=pending. Après démarrage de NiFi, lancez: npm run events:dispatch");
    console.log("Aucun fichier HDFS, compte Better Auth existant ou profil hors des 10 comptes de test n'a été supprimé.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("[seed:demo]", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
