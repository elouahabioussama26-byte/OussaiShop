#!/usr/bin/env node
import "dotenv/config";
import { MongoClient } from "mongodb";
import { demoProducts } from "../src/lib/demo-products.ts";

const DATABASE_NAME = process.env.MONGODB_DB?.trim() || "oussaishop";
const MONGO_URI = process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017";
const APPLY = process.argv.includes("--apply");

async function main() {
  const seedKeys = demoProducts.map((product) => product.seedKey);
  if (new Set(seedKeys).size !== seedKeys.length) {
    throw new Error("Le catalogue contient des seedKey dupliquées.");
  }

  const client = new MongoClient(MONGO_URI, {
    serverSelectionTimeoutMS: 8_000,
    maxPoolSize: 5,
  });

  try {
    await client.connect();
    const products = client.db(DATABASE_NAME).collection("products");
    const matchingCount = await products.countDocuments({
      seedKey: { $in: seedKeys },
    });

    console.log(`Base cible: ${DATABASE_NAME}`);
    console.log(`Produits du catalogue reconnus: ${matchingCount}/${demoProducts.length}`);
    console.log("Mode:", APPLY ? "APPLY — mise à jour des images seulement" : "APERÇU — aucune donnée modifiée");

    if (matchingCount === 0) {
      throw new Error(
        "Aucun produit avec seedKey trouvé. Le script n'a modifié aucune donnée.",
      );
    }

    if (!APPLY) {
      console.log(
        "\nRelancez avec --apply pour actualiser uniquement image.url et image.alt des produits seedés.",
      );
      console.log(
        "Les produits personnalisés sans seedKey, les prix, descriptions, stocks, favoris, paniers, avis et interaction_events restent intacts.",
      );
      return;
    }

    const updatedAt = new Date();
    const operations = demoProducts.map((product) => ({
      updateOne: {
        filter: { seedKey: product.seedKey },
        update: {
          $set: {
            image: product.image,
            updatedAt,
          },
        },
      },
    }));

    const result = await products.bulkWrite(operations, { ordered: false });
    console.log("\nMise à jour terminée:");
    console.log(`- Documents trouvés: ${result.matchedCount}`);
    console.log(`- Documents modifiés: ${result.modifiedCount}`);
    console.log("- Aucune collection n'a été vidée ou recréée.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(
    "[products:refresh-images]",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
