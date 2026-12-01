import { createServerFn } from "@tanstack/react-start";
import { ObjectId, type Filter } from "mongodb";
import { z } from "zod";
import { getMongoDb } from "@/lib/mongodb.server";
import { authMiddleware } from "@/lib/auth/middleware";

type AuthUserDoc = {
  _id: ObjectId | string;
  id?: string;
  name?: string;
  email?: string;
  emailVerified?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date;
  banned?: boolean;
  banReason?: string;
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

type AdminAccountDoc = {
  _id: "admin_account";
  userId: string;
  email: string;
  createdAt: Date;
};

export type ManagedUser = {
  id: string;
  displayName: string;
  email: string;
  role: "customer" | "admin";
  blocked: boolean;
  emailVerified: boolean;
  createdAt: string | null;
};

function getUserId(user: AuthUserDoc): string | null {
  if (typeof user.id === "string" && user.id.length > 0) return user.id;
  if (typeof user._id === "string" && user._id.length > 0) return user._id;
  return user._id instanceof ObjectId ? user._id.toHexString() : null;
}

/** Match Better Auth Mongo documents whether their identifier is stored in id or _id. */
function userFilter(userId: string): Filter<AuthUserDoc> {
  const alternatives: Filter<AuthUserDoc>[] = [{ id: userId }, { _id: userId }];
  if (ObjectId.isValid(userId)) alternatives.push({ _id: new ObjectId(userId) });
  return { $or: alternatives };
}

function asIsoDate(value: Date | string | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function requireAdmin(userId: string) {
  const db = await getMongoDb();
  const adminAccount = await db
    .collection<AdminAccountDoc>("app_settings")
    .findOne({ _id: "admin_account" });

  // The pre-provisioned account marker remains the single source of admin authority.
  if (!adminAccount || adminAccount.userId !== userId) {
    throw new Error("Cette action est réservée à l'administrateur.");
  }
  return { db, adminUserId: adminAccount.userId };
}

const userIdSchema = z.string().trim().min(1).max(128);

export const listManagedUsers = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ManagedUser[]> => {
    const { db, adminUserId } = await requireAdmin(context.userId);
    const [users, profiles] = await Promise.all([
      db.collection<AuthUserDoc>("user").find({}).sort({ createdAt: -1 }).toArray(),
      db.collection<ProfileDoc>("profiles").find({}).toArray(),
    ]);

    const profileById = new Map<string, ProfileDoc>(
      profiles.map((profile) => [profile.userId || profile._id, profile] as const),
    );

    return users.flatMap((user) => {
      const id = getUserId(user);
      if (!id) return [];
      const profile = profileById.get(id);
      const email = (profile?.email || user.email || "").trim();
      return [{
        id,
        displayName:
          profile?.displayName?.trim() ||
          user.name?.trim() ||
          email.split("@")[0] ||
          "Utilisateur",
        email,
        role: id === adminUserId ? "admin" : "customer",
        blocked: user.banned === true,
        emailVerified: user.emailVerified === true,
        createdAt: asIsoDate(user.createdAt),
      }];
    });
  });

const updateManagedUserInput = z.object({
  userId: userIdSchema,
  displayName: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(80),
  email: z.string().trim().email("Adresse e-mail invalide.").max(254),
});

export const updateManagedUser = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof updateManagedUserInput>) =>
    updateManagedUserInput.parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const { db, adminUserId } = await requireAdmin(context.userId);
    if (data.userId === adminUserId) {
      throw new Error("Le compte administrateur principal est protégé.");
    }

    const users = db.collection<AuthUserDoc>("user");
    const target = await users.findOne(userFilter(data.userId));
    if (!target) throw new Error("Utilisateur introuvable.");

    const email = data.email.toLowerCase();
    const duplicate = await users.findOne({ email });
    if (duplicate && getUserId(duplicate) !== data.userId) {
      throw new Error("Cette adresse e-mail est déjà utilisée par un autre compte.");
    }

    const now = new Date();
    const emailChanged = (target.email ?? "").toLowerCase() !== email;
    const result = await users.updateOne(userFilter(data.userId), {
      $set: {
        name: data.displayName,
        email,
        updatedAt: now,
        ...(emailChanged ? { emailVerified: false } : {}),
      },
    });
    if (result.matchedCount === 0) throw new Error("Utilisateur introuvable.");

    await db.collection<ProfileDoc>("profiles").updateOne(
      { _id: data.userId },
      {
        $set: {
          userId: data.userId,
          displayName: data.displayName,
          email,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now, role: "customer" },
      },
      { upsert: true },
    );

    return { ok: true };
  });

const blockManagedUserInput = z.object({
  userId: userIdSchema,
  blocked: z.boolean(),
});

export const setManagedUserBlocked = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof blockManagedUserInput>) =>
    blockManagedUserInput.parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const { db, adminUserId } = await requireAdmin(context.userId);
    if (data.userId === adminUserId) {
      throw new Error("Le compte administrateur principal ne peut pas être bloqué.");
    }

    const users = db.collection<AuthUserDoc>("user");
    const result = await users.updateOne(
      userFilter(data.userId),
      data.blocked
        ? {
            $set: {
              banned: true,
              banReason: "Bloqué par l'administrateur",
              updatedAt: new Date(),
            },
          }
        : {
            $set: { banned: false, updatedAt: new Date() },
            $unset: { banReason: "" },
          },
    );
    if (result.matchedCount === 0) throw new Error("Utilisateur introuvable.");

    // Revoke current sessions immediately. An unblocked user must sign in again.
    if (data.blocked) {
      await db.collection("session").deleteMany({ userId: data.userId });
    }

    return { ok: true };
  });

const deleteManagedUserInput = z.object({ userId: userIdSchema });

export const deleteManagedUser = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof deleteManagedUserInput>) =>
    deleteManagedUserInput.parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const { db, adminUserId } = await requireAdmin(context.userId);
    if (data.userId === adminUserId) {
      throw new Error("Le compte administrateur principal ne peut pas être supprimé.");
    }

    const users = db.collection<AuthUserDoc>("user");
    const target = await users.findOne(userFilter(data.userId));
    if (!target) throw new Error("Utilisateur introuvable.");

    const now = new Date();
    // Keep the existing collections/model. Remove account-owned records and
    // soft-delete reviews so rating/history queries remain consistent.
    await Promise.all([
      db.collection("session").deleteMany({ userId: data.userId }),
      db.collection("account").deleteMany({ userId: data.userId }),
      db.collection("profiles").deleteOne({ _id: data.userId }),
      db.collection("wishlists").deleteMany({ userId: data.userId }),
      db.collection("cart_items").deleteMany({ userId: data.userId }),
      db.collection("product_views").deleteMany({ userId: data.userId }),
      ...(target.email
        ? [db.collection("verification").deleteMany({ identifier: target.email })]
        : []),
      db.collection("reviews").updateMany(
        { userId: data.userId, isDeleted: { $ne: true } },
        { $set: { isDeleted: true, updatedAt: now } },
      ),
    ]);

    const result = await users.deleteOne(userFilter(data.userId));
    if (result.deletedCount === 0) throw new Error("La suppression du compte a échoué.");

    // interaction_events are intentionally retained as append-only analytics history.
    return { ok: true };
  });
