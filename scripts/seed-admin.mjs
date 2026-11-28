#!/usr/bin/env node
import "dotenv/config";
import { MongoClient } from "mongodb";

const readEnv = (name, fallback = "") => process.env[name]?.trim() || fallback;

const adminEmail = readEnv("ADMIN_EMAIL", "admin@fpk.usms.ac.ma").toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD ?? "";
const adminName = readEnv("ADMIN_NAME", "Administrateur");
const authBaseUrl = readEnv(
  "ADMIN_SEED_AUTH_URL",
  readEnv("BETTER_AUTH_URL", "http://127.0.0.1:8080"),
).replace(/\/+$/, "");
const mongoUri = readEnv("MONGODB_URI", "mongodb://127.0.0.1:27017");
const databaseName = readEnv("MONGODB_DB", "oussaishop");

function requireConfiguration() {
  if (!adminEmail || !adminEmail.includes("@")) {
    throw new Error("ADMIN_EMAIL doit contenir une adresse e-mail valide.");
  }
  if (adminPassword.length < 8) {
    throw new Error("Définissez ADMIN_PASSWORD dans .env (8 caractères minimum).");
  }
}

async function callAuth(endpoint, body) {
  const response = await fetch(`${authBaseUrl}/api/auth/${endpoint}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: authBaseUrl,
      referer: `${authBaseUrl}/register`,
    },
    body: JSON.stringify(body),
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    // The error below reports an unreadable response without exposing secrets.
  }

  if (!response.ok) {
    const reason =
      payload.message ??
      payload.error ??
      `HTTP ${response.status}`;
    throw new Error(`Better Auth a refusé l'opération: ${reason}`);
  }

  return payload;
}

function userIdFrom(user) {
  const id = user?.id ?? user?._id;
  if (typeof id === "string" && id.length > 0) return id;
  if (id && typeof id.toHexString === "function") return id.toHexString();
  return null;
}

async function main() {
  requireConfiguration();

  const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db(databaseName);
    const settings = db.collection("app_settings");
    const users = db.collection("user");
    const profiles = db.collection("profiles");

    const existingMarker = await settings.findOne({ _id: "admin_account" });
    let adminUserId = existingMarker?.userId;

    if (existingMarker && existingMarker.email !== adminEmail) {
      throw new Error(
        `Un autre compte administrateur est déjà configuré (${existingMarker.email}).`,
      );
    }

    if (!adminUserId) {
      const existingUser = await users.findOne({ email: adminEmail });
      let authResult;

      if (existingUser) {
        // Never promote an existing account unless the supplied password proves
        // that the operator controls that account.
        authResult = await callAuth("sign-in/email", {
          email: adminEmail,
          password: adminPassword,
        });
      } else {
        authResult = await callAuth("sign-up/email", {
          name: adminName,
          email: adminEmail,
          password: adminPassword,
        });
      }

      adminUserId =
        userIdFrom(authResult.user) ??
        userIdFrom(authResult.data?.user);

      if (!adminUserId) {
        const persistedUser = await users.findOne({ email: adminEmail });
        adminUserId = userIdFrom(persistedUser);
      }
      if (!adminUserId) {
        throw new Error(
          "Le compte a été authentifié, mais son identifiant MongoDB est introuvable.",
        );
      }

      try {
        await settings.insertOne({
          _id: "admin_account",
          userId: adminUserId,
          email: adminEmail,
          createdAt: new Date(),
        });
      } catch (error) {
        if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) {
          throw error;
        }
        const winningMarker = await settings.findOne({ _id: "admin_account" });
        if (winningMarker?.userId !== adminUserId || winningMarker?.email !== adminEmail) {
          throw new Error("Un autre compte administrateur a été initialisé simultanément.");
        }
      }
    }

    const now = new Date();
    await profiles.updateOne(
      { _id: adminUserId },
      {
        $set: {
          userId: adminUserId,
          email: adminEmail,
          displayName: adminName,
          role: "admin",
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );

    // Remove the legacy one-time-token record; it is no longer used.
    await settings.deleteOne({ _id: "admin_bootstrap" });

    console.log(`Compte administrateur prêt: ${adminEmail}`);
    console.log("Connectez-vous depuis /login avec le mot de passe défini dans .env.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("[admin:seed]", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
