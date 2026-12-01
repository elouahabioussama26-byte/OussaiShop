import { createServerFn } from "@tanstack/react-start";
import { ObjectId, type Filter } from "mongodb";
import { z } from "zod";
import { getMongoDb } from "@/lib/mongodb.server";
import {
  getProductViewCounts,
  recordInteraction,
  replayPendingInteractionProjections,
} from "@/lib/interaction-events.server";
import { authMiddleware } from "@/lib/auth/middleware";

export type ProductCard = {
  id: string;
  name: string;
  brand: string;
  category: string;
  priceCents: number;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
  hasUploadedImage?: boolean;
  hue: string;
  stock: number;
  avgRating: number;
  reviewCount: number;
  wished: boolean;
  cartQty: number;
  viewCount: number;
};

export type ReviewRow = {
  id: string;
  rating: number;
  comment: string;
  displayName: string;
  createdAt: string;
  mine: boolean;
};

export type Profile = {
  userId: string;
  displayName: string;
  role: "customer" | "admin";
  email: string;
};

type RecommendationRunDoc = {
  userId: string;
  runDate: string;
  modelVersion: string;
  generatedAt: Date;
  recommendations: Array<{
    productId: string;
    score: number;
    rank: number;
  }>;
};

export type RecommendedProductsResult = {
  products: ProductCard[];
  source: "als" | "popular";
  runDate: string | null;
  modelVersion: string | null;
};

type ProductDoc = {
  _id: ObjectId;
  name: string;
  brand: string;
  category: string;
  priceCents: number;
  description: string;
  image?: { url: string; alt: string };
  hue: string;
  stock: number;
  /** Legacy counter retained when existing product records are read. */
  views?: number;
  isActive?: boolean;
  seedKey?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

type ProfileDoc = {
  _id: string;
  userId: string;
  displayName: string;
  role: "customer" | "admin";
  email: string;
  createdAt: Date;
  updatedAt: Date;
};

type WishlistDoc = {
  userId: string;
  productId: ObjectId;
  isActive?: boolean;
  createdAt: Date;
  updatedAt?: Date;
  lastEventId?: string;
};

type CartDoc = {
  userId: string;
  productId: ObjectId;
  qty: number;
  createdAt: Date;
  updatedAt?: Date;
  lastEventId?: string;
};

type ReviewDoc = {
  _id: ObjectId;
  userId: string;
  productId: ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt?: Date;
  lastEventId?: string;
  isDeleted?: boolean;
};

type RatingStat = {
  _id: ObjectId;
  avgRating: number;
  reviewCount: number;
};

type ServerIdentity = {
  userId: string;
  userEmail: string | null;
  userName: string | null;
};

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Identifiant produit invalide");

type AdminAccountDoc = {
  _id: "admin_account";
  userId: string;
  email: string;
  createdAt: Date;
};

async function ensureProfileRecord(
  identity: ServerIdentity,
  requestedName?: string,
): Promise<Profile> {
  const email = (identity.userEmail ?? "").trim().toLowerCase();
  if (!email) {
    throw new Error("Votre compte doit posséder une adresse e-mail valide.");
  }

  const db = await getMongoDb();
  const profiles = db.collection<ProfileDoc>("profiles");
  const adminAccount = await db
    .collection<AdminAccountDoc>("app_settings")
    .findOne({ _id: "admin_account" });
  // Admin privileges belong only to the pre-provisioned Better Auth user ID.
  // An email or client-submitted field can never grant the admin role.
  const role = adminAccount?.userId === identity.userId ? "admin" : "customer";
  const existing = await profiles.findOne({ _id: identity.userId });
  const displayName =
    requestedName?.trim().slice(0, 80) ||
    identity.userName?.trim() ||
    existing?.displayName ||
    email.split("@")[0] ||
    "Client";
  const now = new Date();

  await profiles.updateOne(
    { _id: identity.userId },
    {
      $set: {
        userId: identity.userId,
        email,
        displayName,
        role,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  );

  return { userId: identity.userId, displayName, role, email };
}

function mapProduct(
  product: ProductDoc,
  stats: RatingStat | undefined,
  wished: boolean,
  cartQty: number,
  eventViewCount: number,
): ProductCard {
  return {
    id: product._id.toHexString(),
    name: product.name,
    brand: product.brand,
    category: product.category,
    priceCents: Number(product.priceCents),
    description: product.description,
    imageUrl: product.image?.url?.startsWith("data:image/") ? undefined : product.image?.url,
    imageAlt: product.image?.alt,
    hasUploadedImage: Boolean(product.image?.url?.startsWith("data:image/")),
    hue: product.hue,
    stock: Number(product.stock),
    avgRating: stats ? Math.round(stats.avgRating * 10) / 10 : 0,
    reviewCount: stats?.reviewCount ?? 0,
    wished,
    cartQty,
    viewCount: (product.views ?? 0) + eventViewCount,
  };
}

async function loadProductCards(
  userId: string,
  filter: Filter<ProductDoc> = {},
): Promise<ProductCard[]> {
  const db = await getMongoDb();
  await replayPendingInteractionProjections(db);

  const products = await db
    .collection<ProductDoc>("products")
    .find({ isActive: { $ne: false }, ...filter })
    .sort({ createdAt: -1 })
    .toArray();

  if (products.length === 0) return [];

  const productIds = products.map((product) => product._id);
  const [ratingStats, wishRows, cartRows, viewCounts] = await Promise.all([
    db.collection<ReviewDoc>("reviews")
      .aggregate<RatingStat>([
        { $match: { productId: { $in: productIds }, isDeleted: { $ne: true } } },
        {
          $group: {
            _id: "$productId",
            avgRating: { $avg: "$rating" },
            reviewCount: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    db.collection<WishlistDoc>("wishlists")
      .find(
        {
          userId,
          productId: { $in: productIds },
          isActive: { $ne: false },
        },
        { projection: { productId: 1 } },
      )
      .toArray(),
    db.collection<CartDoc>("cart_items")
      .find(
        { userId, productId: { $in: productIds }, qty: { $gt: 0 } },
        { projection: { productId: 1, qty: 1 } },
      )
      .toArray(),
    getProductViewCounts(db, productIds),
  ]);

  const statsByProduct = new Map(
    ratingStats.map((row) => [row._id.toHexString(), row]),
  );
  const wishedIds = new Set(wishRows.map((row) => row.productId.toHexString()));
  const cartQtyByProduct = new Map(
    cartRows.map((row) => [row.productId.toHexString(), row.qty]),
  );

  return products.map((product) => {
    const id = product._id.toHexString();
    return mapProduct(
      product,
      statsByProduct.get(id),
      wishedIds.has(id),
      cartQtyByProduct.get(id) ?? 0,
      viewCounts.get(id) ?? 0,
    );
  });
}

async function requireActiveProduct(productId: ObjectId): Promise<ProductDoc> {
  const db = await getMongoDb();
  const product = await db.collection<ProductDoc>("products").findOne({
    _id: productId,
    isActive: { $ne: false },
  });
  if (!product) throw new Error("Produit introuvable ou indisponible.");
  return product;
}

export const ensureProfile = createServerFn({ method: "POST" })
  .validator((input: { displayName?: string }) =>
    z.object({
      displayName: z.string().trim().max(80).optional(),
    }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<Profile> =>
    ensureProfileRecord(context, data.displayName),
  );

export const getProfile = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<Profile> =>
    ensureProfileRecord(context),
  );

export const getProductImage = createServerFn({ method: "POST" })
  .validator((input: { productId: string }) =>
    z.object({ productId: objectIdSchema }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ data }): Promise<{ imageUrl: string | null; imageAlt: string | null }> => {
    const product = await requireActiveProduct(new ObjectId(data.productId));
    const imageUrl = product.image?.url ?? null;
    return {
      imageUrl: imageUrl?.startsWith("data:image/") ? imageUrl : null,
      imageAlt: product.image?.alt ?? null,
    };
  });

export const listProducts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ProductCard[]> =>
    loadProductCards(context.userId),
  );

export const getProduct = createServerFn({ method: "POST" })
  .validator((input: { productId: string; trackView?: boolean }) =>
    z.object({
      productId: objectIdSchema,
      trackView: z.boolean().optional().default(true),
    }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ product: ProductCard; reviews: ReviewRow[] } | null> => {
    const productId = new ObjectId(data.productId);
    const db = await getMongoDb();
    const product = await requireActiveProduct(productId);

    // Record a product view only for the initial visit, not for a review refresh.
    if (data.trackView) {
      await recordInteraction(db, {
        eventType: "product_view",
        userId: context.userId,
        product,
        properties: { source: "product_detail" },
      });
    }

    const [reviews, ratingRows, wish, cart, viewCounts] = await Promise.all([
      db.collection<ReviewDoc>("reviews")
        .find({ productId, isDeleted: { $ne: true } })
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection<ReviewDoc>("reviews")
        .aggregate<RatingStat>([
          { $match: { productId, isDeleted: { $ne: true } } },
          {
            $group: {
              _id: "$productId",
              avgRating: { $avg: "$rating" },
              reviewCount: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      db.collection<WishlistDoc>("wishlists").findOne({
        userId: context.userId,
        productId,
        isActive: { $ne: false },
      }),
      db.collection<CartDoc>("cart_items").findOne({
        userId: context.userId,
        productId,
        qty: { $gt: 0 },
      }),
      getProductViewCounts(db, [productId]),
    ]);

    const reviewerIds = [...new Set(reviews.map((review) => review.userId))];
    const reviewerProfiles = reviewerIds.length
      ? await db.collection<ProfileDoc>("profiles")
          .find({ _id: { $in: reviewerIds } })
          .toArray()
      : [];
    const namesByUser = new Map(
      reviewerProfiles.map((profile) => [profile.userId, profile.displayName]),
    );
    const reviewRows: ReviewRow[] = reviews.map((review) => ({
      id: review._id.toHexString(),
      rating: review.rating,
      comment: review.comment,
      displayName: namesByUser.get(review.userId) ?? "Client",
      createdAt: review.createdAt.toISOString().slice(0, 10),
      mine: review.userId === context.userId,
    }));

    return {
      product: mapProduct(
        product,
        ratingRows[0],
        Boolean(wish),
        cart?.qty ?? 0,
        viewCounts.get(productId.toHexString()) ?? 0,
      ),
      reviews: reviewRows,
    };
  });

export const toggleWishlist = createServerFn({ method: "POST" })
  .validator((input: { productId: string }) =>
    z.object({ productId: objectIdSchema }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ wished: boolean }> => {
    const productId = new ObjectId(data.productId);
    const product = await requireActiveProduct(productId);
    const db = await getMongoDb();
    await replayPendingInteractionProjections(db);
    const wishlists = db.collection<WishlistDoc>("wishlists");
    const existing = await wishlists.findOne({
      userId: context.userId,
      productId,
      isActive: { $ne: false },
    });
    const eventType = existing ? "wishlist_removed" : "wishlist_added";

    await recordInteraction(db, {
      eventType,
      userId: context.userId,
      product,
      properties: { action: eventType === "wishlist_added" ? "add" : "remove" },
    });
    return { wished: eventType === "wishlist_added" };
  });

export const setCartQty = createServerFn({ method: "POST" })
  .validator((input: { productId: string; qty: number }) =>
    z.object({
      productId: objectIdSchema,
      qty: z.number().int().min(0).max(12),
    }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ qty: number }> => {
    const productId = new ObjectId(data.productId);
    const product = await requireActiveProduct(productId);
    const db = await getMongoDb();
    await replayPendingInteractionProjections(db);
    const cartItems = db.collection<CartDoc>("cart_items");
    const existing = await cartItems.findOne({
      userId: context.userId,
      productId,
      qty: { $gt: 0 },
    });
    const previousQty = existing?.qty ?? 0;

    if (data.qty > product.stock) {
      throw new Error("La quantité demandée dépasse le stock disponible.");
    }
    if (data.qty === previousQty) return { qty: data.qty };

    const eventType =
      data.qty === 0
        ? "cart_item_removed"
        : previousQty === 0
          ? "cart_item_added"
          : "cart_item_quantity_changed";

    await recordInteraction(db, {
      eventType,
      userId: context.userId,
      product,
      properties: {
        previous_qty: previousQty,
        quantity: data.qty,
      },
    });
    return { qty: data.qty };
  });

const reviewInput = z.object({
  productId: objectIdSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(600),
});

export const saveReview = createServerFn({ method: "POST" })
  .validator((input: { productId: string; rating: number; comment: string }) =>
    reviewInput.parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const productId = new ObjectId(data.productId);
    const product = await requireActiveProduct(productId);
    const db = await getMongoDb();
    await replayPendingInteractionProjections(db);
    const existing = await db.collection<ReviewDoc>("reviews").findOne({
      userId: context.userId,
      productId,
      isDeleted: { $ne: true },
    });

    await recordInteraction(db, {
      eventType: existing ? "review_updated" : "review_created",
      userId: context.userId,
      product,
      properties: {
        rating: data.rating,
        comment: data.comment,
      },
    });
    return { ok: true };
  });

export const deleteOwnReview = createServerFn({ method: "POST" })
  .validator((input: { productId: string }) =>
    z.object({ productId: objectIdSchema }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const productId = new ObjectId(data.productId);
    const product = await requireActiveProduct(productId);
    const db = await getMongoDb();
    await replayPendingInteractionProjections(db);

    const existing = await db.collection<ReviewDoc>("reviews").findOne({
      userId: context.userId,
      productId,
      isDeleted: { $ne: true },
    });
    if (!existing) {
      throw new Error("Votre avis est introuvable ou déjà supprimé.");
    }

    // Keep an append-only event and project a timestamp-ordered tombstone.
    await recordInteraction(db, {
      eventType: "review_deleted",
      userId: context.userId,
      product,
      properties: {},
    });
    return { ok: true };
  });

const productImageUrlSchema = z
  .string()
  .trim()
  .max(700_000)
  .refine((value) => {
    if (!value) return true;
    if (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)) {
      return true;
    }
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Image invalide. Utilisez une URL HTTP(S) ou une image PNG/JPEG/WebP de 500 Ko maximum.");

const productInput = z.object({
  name: z.string().trim().min(2).max(80),
  brand: z.string().trim().min(2).max(40),
  category: z.enum(["Sport", "Maison", "Électronique", "Mode"]),
  priceEuros: z.number().positive().max(9999),
  description: z.string().trim().min(8).max(500),
  stock: z.number().int().min(0).max(999),
  hue: z.enum(["forest", "sand", "ink", "clay"]),
  imageUrl: productImageUrlSchema.optional(),
});

const updateProductInput = productInput.extend({
  productId: objectIdSchema,
});

export const createProduct = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof productInput>) => productInput.parse(input))
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ id: string }> => {
    const profile = await ensureProfileRecord(context);
    if (profile.role !== "admin") {
      throw new Error("Réservé à l'administrateur.");
    }

    const db = await getMongoDb();
    const now = new Date();
    const result = await db.collection<ProductDoc>("products").insertOne({
      name: data.name,
      brand: data.brand,
      category: data.category,
      priceCents: Math.round(data.priceEuros * 100),
      description: data.description,
      hue: data.hue,
      stock: data.stock,
      ...(data.imageUrl ? { image: { url: data.imageUrl, alt: data.name } } : {}),
      createdBy: context.userId,
      isActive: true,
      views: 0,
      createdAt: now,
      updatedAt: now,
    });

    return { id: result.insertedId.toHexString() };
  });

export const updateProduct = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof updateProductInput>) =>
    updateProductInput.parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const profile = await ensureProfileRecord(context);
    if (profile.role !== "admin") {
      throw new Error("Seul l'administrateur peut modifier un produit.");
    }

    const db = await getMongoDb();
    const { productId: productIdString, imageUrl, ...fields } = data;
    const productId = new ObjectId(productIdString);
    const setFields = {
      name: fields.name,
      brand: fields.brand,
      category: fields.category,
      priceCents: Math.round(fields.priceEuros * 100),
      description: fields.description,
      hue: fields.hue,
      stock: fields.stock,
      updatedAt: new Date(),
      ...(imageUrl ? { image: { url: imageUrl, alt: fields.name } } : {}),
    };

    const filter = { _id: productId, isActive: { $ne: false } };
    const products = db.collection<ProductDoc>("products");
    const result = imageUrl === ""
      ? await products.updateOne(filter, {
          $set: setFields,
          $unset: { image: "" },
        })
      : await products.updateOne(filter, { $set: setFields });

    if (result.matchedCount === 0) {
      throw new Error("Produit introuvable ou supprimé.");
    }

    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .validator((input: { productId: string }) =>
    z.object({ productId: objectIdSchema }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const profile = await ensureProfileRecord(context);
    if (profile.role !== "admin") {
      throw new Error("Seul l'administrateur peut supprimer un produit.");
    }

    const db = await getMongoDb();
    const result = await db.collection<ProductDoc>("products").updateOne(
      { _id: new ObjectId(data.productId), isActive: { $ne: false } },
      { $set: { isActive: false, updatedAt: new Date() } },
    );
    if (result.matchedCount === 0) {
      throw new Error("Produit introuvable ou déjà supprimé.");
    }

    return { ok: true };
  });

export const listMine = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ wishlist: ProductCard[]; cart: ProductCard[] }> => {
    const products = await loadProductCards(context.userId);
    return {
      wishlist: products.filter((product) => product.wished),
      cart: products.filter((product) => product.cartQty > 0),
    };
  });

/**
 * Return the latest ALS recommendations for the authenticated user.
 * Product details are always reloaded from the active MongoDB catalogue;
 * stale/deleted products and products the user has since interacted with
 * are excluded. If no usable ALS row exists, use a popularity fallback.
 */
export const getRecommendedProducts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<RecommendedProductsResult> => {
    const db = await getMongoDb();
    const recommendationRuns = db.collection<RecommendationRunDoc>(
      "user_recommendations",
    );

    const latestRun = await recommendationRuns
      .find({ userId: context.userId })
      .sort({ runDate: -1, generatedAt: -1 })
      .limit(1)
      .next();

    const [catalogue, interactedValues] = await Promise.all([
      loadProductCards(context.userId),
      db.collection("interaction_events").distinct("product_id", {
        user_id: context.userId,
      }),
    ]);

    const catalogueById = new Map(
      catalogue.map((product) => [product.id, product]),
    );
    const interactedIds = new Set(
      interactedValues.map((value) =>
        value instanceof ObjectId ? value.toHexString() : String(value),
      ),
    );

    const personalized = (latestRun?.recommendations ?? [])
      .slice()
      .sort((a, b) => a.rank - b.rank)
      .filter((recommendation) =>
        ObjectId.isValid(recommendation.productId) &&
        !interactedIds.has(recommendation.productId),
      )
      .map((recommendation) => catalogueById.get(recommendation.productId))
      .filter((product): product is ProductCard => Boolean(product))
      .slice(0, 10);

    if (personalized.length > 0) {
      return {
        products: personalized,
        source: "als",
        runDate: latestRun?.runDate ?? null,
        modelVersion: latestRun?.modelVersion ?? null,
      };
    }

    const popularityOrder = (a: ProductCard, b: ProductCard) =>
      b.viewCount - a.viewCount ||
      b.reviewCount - a.reviewCount ||
      b.avgRating - a.avgRating ||
      a.name.localeCompare(b.name, "fr");

    const unseenPopular = catalogue
      .filter((product) => !interactedIds.has(product.id))
      .sort(popularityOrder)
      .slice(0, 10);

    const fallback = unseenPopular.length > 0
      ? unseenPopular
      : [...catalogue].sort(popularityOrder).slice(0, 10);

    return {
      products: fallback,
      source: "popular",
      runDate: null,
      modelVersion: null,
    };
  });
