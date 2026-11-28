import { createServerFn } from "@tanstack/react-start";
import { ObjectId, type Filter } from "mongodb";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getMongoDb } from "@/lib/mongodb.server";
import { authMiddleware } from "@/lib/auth/middleware";

export type ProductCard = {
  id: string;
  name: string;
  brand: string;
  category: string;
  priceCents: number;
  description: string;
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

type ProductDoc = {
  _id: ObjectId;
  name: string;
  brand: string;
  category: string;
  priceCents: number;
  description: string;
  hue: string;
  stock: number;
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
  createdAt: Date;
};

type CartDoc = {
  userId: string;
  productId: ObjectId;
  qty: number;
  createdAt: Date;
  updatedAt: Date;
};

type ReviewDoc = {
  _id: ObjectId;
  userId: string;
  productId: ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
};

type RatingStat = {
  _id: ObjectId;
  avgRating: number;
  reviewCount: number;
};

type ProductViewDoc = {
  userId: string;
  productId: ObjectId;
  bucket: number;
  viewedAt: Date;
};

type ServerIdentity = {
  userId: string;
  userEmail: string | null;
  userName: string | null;
};

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Identifiant produit invalide");

type AdminBootstrapDoc = {
  _id: "admin_bootstrap";
  secretHash: string;
  usedAt?: Date;
  usedBy?: string;
};

/**
 * One-time administrator bootstrap. The secret is stored only as a SHA-256
 * digest and claimed with a single-document atomic update, so two registrations
 * cannot both become the first administrator.
 */
async function claimAdminBootstrap(
  db: Awaited<ReturnType<typeof getMongoDb>>,
  userId: string,
  suppliedToken?: string,
): Promise<boolean> {
  const configuredToken = process.env.ADMIN_BOOTSTRAP_TOKEN?.trim();
  if (!configuredToken || !suppliedToken) return false;

  const configuredHash = createHash("sha256").update(configuredToken).digest("hex");
  const suppliedHash = createHash("sha256").update(suppliedToken).digest("hex");
  const hashesMatch = timingSafeEqual(
    Buffer.from(configuredHash, "hex"),
    Buffer.from(suppliedHash, "hex"),
  );
  if (!hashesMatch) return false;

  const settings = db.collection<AdminBootstrapDoc>("app_settings");
  try {
    await settings.updateOne(
      { _id: "admin_bootstrap" },
      { $setOnInsert: { secretHash: configuredHash } },
      { upsert: true },
    );
  } catch (error) {
    // A concurrent first registration may win the unique _id insert.
    if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) {
      throw error;
    }
  }

  const result = await settings.updateOne(
    {
      _id: "admin_bootstrap",
      secretHash: configuredHash,
      usedAt: { $exists: false },
    },
    { $set: { usedAt: new Date(), usedBy: userId } },
  );
  return result.modifiedCount === 1;
}

async function ensureProfileRecord(
  identity: ServerIdentity,
  requestedName?: string,
  adminBootstrapToken?: string,
): Promise<Profile> {
  const email = (identity.userEmail ?? "").trim().toLowerCase();
  if (!email) {
    throw new Error("Votre compte doit posséder une adresse e-mail valide.");
  }

  const db = await getMongoDb();
  const profiles = db.collection<ProfileDoc>("profiles");
  const existing = await profiles.findOne({ _id: identity.userId });
  const claimedAdmin = existing?.role === "admin"
    ? true
    : await claimAdminBootstrap(db, identity.userId, adminBootstrapToken);
  const role = claimedAdmin ? "admin" : "customer";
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
): ProductCard {
  return {
    id: product._id.toHexString(),
    name: product.name,
    brand: product.brand,
    category: product.category,
    priceCents: Number(product.priceCents),
    description: product.description,
    hue: product.hue,
    stock: Number(product.stock),
    avgRating: stats ? Math.round(stats.avgRating * 10) / 10 : 0,
    reviewCount: stats?.reviewCount ?? 0,
    wished,
    cartQty,
    viewCount: product.views ?? 0,
  };
}

async function loadProductCards(
  userId: string,
  filter: Filter<ProductDoc> = {},
): Promise<ProductCard[]> {
  const db = await getMongoDb();
  const products = await db
    .collection<ProductDoc>("products")
    .find({ isActive: { $ne: false }, ...filter })
    .sort({ createdAt: -1 })
    .toArray();

  if (products.length === 0) return [];

  const productIds = products.map((product) => product._id);
  const [ratingStats, wishRows, cartRows] = await Promise.all([
    db.collection<ReviewDoc>("reviews")
      .aggregate<RatingStat>([
        { $match: { productId: { $in: productIds } } },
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
        { userId, productId: { $in: productIds } },
        { projection: { productId: 1 } },
      )
      .toArray(),
    db.collection<CartDoc>("cart_items")
      .find(
        { userId, productId: { $in: productIds } },
        { projection: { productId: 1, qty: 1 } },
      )
      .toArray(),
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
  .validator((input: { displayName?: string; adminBootstrapToken?: string }) =>
    z.object({
      displayName: z.string().trim().max(80).optional(),
      adminBootstrapToken: z.string().max(200).optional(),
    }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<Profile> =>
    ensureProfileRecord(context, data.displayName, data.adminBootstrapToken),
  );

export const getProfile = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<Profile> =>
    ensureProfileRecord(context),
  );

export const listProducts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ProductCard[]> =>
    loadProductCards(context.userId),
  );

export const getProduct = createServerFn({ method: "POST" })
  .validator((input: { productId: string }) =>
    z.object({ productId: objectIdSchema }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ product: ProductCard; reviews: ReviewRow[] } | null> => {
    const productId = new ObjectId(data.productId);
    const db = await getMongoDb();
    const product = await requireActiveProduct(productId);
    const now = new Date();
    const bucket = Math.floor(now.getTime() / 30_000);

    try {
      const viewResult = await db.collection<ProductViewDoc>("product_views").updateOne(
        { userId: context.userId, productId, bucket },
        {
          $setOnInsert: {
            userId: context.userId,
            productId,
            bucket,
            viewedAt: now,
          },
        },
        { upsert: true },
      );
      if (viewResult.upsertedCount > 0) {
        await db.collection<ProductDoc>("products").updateOne(
          { _id: productId },
          { $inc: { views: 1 }, $set: { updatedAt: now } },
        );
        product.views = (product.views ?? 0) + 1;
      }
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) {
        throw error;
      }
    }

    const [reviews, ratingRows, wish, cart] = await Promise.all([
      db.collection<ReviewDoc>("reviews")
        .find({ productId })
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection<ReviewDoc>("reviews")
        .aggregate<RatingStat>([
          { $match: { productId } },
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
      }),
      db.collection<CartDoc>("cart_items").findOne({
        userId: context.userId,
        productId,
      }),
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
      product: mapProduct(product, ratingRows[0], Boolean(wish), cart?.qty ?? 0),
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
    await requireActiveProduct(productId);
    const db = await getMongoDb();
    const wishlists = db.collection<WishlistDoc>("wishlists");
    const existing = await wishlists.findOne({ userId: context.userId, productId });

    if (existing) {
      await wishlists.deleteOne({ _id: existing._id });
      return { wished: false };
    }

    try {
      await wishlists.updateOne(
        { userId: context.userId, productId },
        {
          $setOnInsert: {
            userId: context.userId,
            productId,
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) {
        throw error;
      }
    }
    return { wished: true };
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
    const cartItems = db.collection<CartDoc>("cart_items");

    if (data.qty <= 0) {
      await cartItems.deleteOne({ userId: context.userId, productId });
      return { qty: 0 };
    }
    if (data.qty > product.stock) {
      throw new Error("La quantité demandée dépasse le stock disponible.");
    }

    const now = new Date();
    await cartItems.updateOne(
      { userId: context.userId, productId },
      {
        $set: { qty: data.qty, updatedAt: now },
        $setOnInsert: { userId: context.userId, productId, createdAt: now },
      },
      { upsert: true },
    );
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
    await requireActiveProduct(productId);
    const db = await getMongoDb();
    const now = new Date();

    await db.collection<ReviewDoc>("reviews").updateOne(
      { userId: context.userId, productId },
      {
        $set: {
          rating: data.rating,
          comment: data.comment,
          createdAt: now,
          updatedAt: now,
        },
        $setOnInsert: { userId: context.userId, productId },
      },
      { upsert: true },
    );
    return { ok: true };
  });

const productInput = z.object({
  name: z.string().trim().min(2).max(80),
  brand: z.string().trim().min(2).max(40),
  category: z.enum(["Sport", "Maison", "Électronique", "Mode"]),
  priceEuros: z.number().positive().max(9999),
  description: z.string().trim().min(8).max(500),
  stock: z.number().int().min(0).max(999),
  hue: z.enum(["forest", "sand", "ink", "clay"]),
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
      createdBy: context.userId,
      isActive: true,
      views: 0,
      createdAt: now,
      updatedAt: now,
    });

    return { id: result.insertedId.toHexString() };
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
