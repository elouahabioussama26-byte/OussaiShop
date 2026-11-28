import { randomUUID } from "node:crypto";
import {
  ObjectId,
  type Collection,
  type Db,
  type Filter,
  type OptionalUnlessRequiredId,
} from "mongodb";

export type InteractionEventType =
  | "product_view"
  | "wishlist_added"
  | "wishlist_removed"
  | "cart_item_added"
  | "cart_item_quantity_changed"
  | "cart_item_removed"
  | "review_created"
  | "review_updated"
  | "review_deleted";

type ProductSnapshot = {
  name: string;
  brand: string;
  category: string;
  price_cents: number;
};

type InteractionProperties = Record<
  string,
  string | number | boolean | null
>;

type InteractionEventDocument = {
  _id: ObjectId;
  event_id: string;
  schema_version: 1;
  event_type: InteractionEventType;
  event_timestamp: Date;
  user_id: string;
  product_id: ObjectId;
  product: ProductSnapshot;
  properties: InteractionProperties;
  projection: {
    status: "pending" | "processed";
    processed_at?: Date;
    last_error?: string;
  };
  nifi: {
    status: "pending" | "sent";
    attempts: number;
    last_attempt_at?: Date;
    sent_at?: Date;
    last_error?: string;
  };
  createdAt: Date;
};

type EventInput = {
  eventType: InteractionEventType;
  userId: string;
  product: {
    _id: ObjectId;
    name: string;
    brand: string;
    category: string;
    priceCents: number;
  };
  properties?: InteractionProperties;
};

type ProjectionBase = {
  _id?: ObjectId;
  userId: string;
  productId: ObjectId;
  createdAt: Date;
  updatedAt?: Date;
  lastEventId?: string;
};

type WishlistProjection = ProjectionBase & {
  isActive?: boolean;
};

type CartProjection = ProjectionBase & {
  qty: number;
};

type ReviewProjection = ProjectionBase & {
  rating?: number;
  comment?: string;
  isDeleted?: boolean;
};

function isDuplicateKey(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000,
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 500) : "Unknown error";
}

function toNifiPayload(event: InteractionEventDocument) {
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

/**
 * Apply a state event to its operational projection. The event log remains the
 * source of truth. Timestamp + event-id ordering prevents an older replay from
 * overwriting a newer user's action.
 */
async function upsertLatestState<T extends ProjectionBase>(
  collection: Collection<T>,
  event: InteractionEventDocument,
  fields: Partial<T>,
): Promise<void> {
  const identity = {
    userId: event.user_id,
    productId: event.product_id,
  };
  const orderedFilter = {
    ...identity,
    $or: [
      { updatedAt: { $exists: false } },
      { updatedAt: { $lt: event.event_timestamp } },
      {
        updatedAt: event.event_timestamp,
        lastEventId: { $lt: event.event_id },
      },
    ],
  } as Filter<T>;

  const state = {
    ...fields,
    updatedAt: event.event_timestamp,
    lastEventId: event.event_id,
  } as Partial<T>;

  const updated = await collection.updateOne(
    orderedFilter,
    { $set: state },
  );
  if (updated.matchedCount > 0) return;

  try {
    await collection.insertOne({
      ...identity,
      ...fields,
      createdAt: event.event_timestamp,
      updatedAt: event.event_timestamp,
      lastEventId: event.event_id,
    } as OptionalUnlessRequiredId<T>);
  } catch (error) {
    // Another request may have inserted the unique user/product projection.
    if (!isDuplicateKey(error)) throw error;
    await collection.updateOne(orderedFilter, { $set: state });
  }
}

async function applyProjection(
  db: Db,
  event: InteractionEventDocument,
): Promise<void> {
  switch (event.event_type) {
    case "product_view":
      // Views are counted directly from the append-only event collection.
      return;

    case "wishlist_added":
    case "wishlist_removed":
      await upsertLatestState(
        db.collection<WishlistProjection>("wishlists"),
        event,
        { isActive: event.event_type === "wishlist_added" },
      );
      return;

    case "cart_item_added":
    case "cart_item_quantity_changed":
    case "cart_item_removed":
      await upsertLatestState(
        db.collection<CartProjection>("cart_items"),
        event,
        { qty: Number(event.properties.quantity ?? 0) },
      );
      return;

    case "review_created":
    case "review_updated":
      await upsertLatestState(
        db.collection<ReviewProjection>("reviews"),
        event,
        {
          rating: Number(event.properties.rating),
          comment: String(event.properties.comment ?? ""),
          isDeleted: false,
        },
      );
      return;

    case "review_deleted": {
      const reviews = db.collection<ReviewProjection>("reviews");
      await upsertLatestState(reviews, event, { isDeleted: true });
      // Keep the ordering tombstone, but remove the current review text/rating.
      await reviews.updateOne(
        {
          userId: event.user_id,
          productId: event.product_id,
          lastEventId: event.event_id,
          isDeleted: true,
        },
        { $unset: { rating: "", comment: "" } },
      );
      return;
    }
  }
}

async function markProjectionProcessed(
  db: Db,
  event: InteractionEventDocument,
): Promise<void> {
  await db.collection<InteractionEventDocument>("interaction_events").updateOne(
    { _id: event._id },
    {
      $set: {
        "projection.status": "processed",
        "projection.processed_at": new Date(),
      },
      $unset: { "projection.last_error": "" },
    },
  );
  event.projection.status = "processed";
}

/** Retry events whose MongoDB operational projection was interrupted. */
export async function replayPendingInteractionProjections(
  db: Db,
  batchSize = 25,
): Promise<number> {
  const pending = await db
    .collection<InteractionEventDocument>("interaction_events")
    .find({ "projection.status": "pending" })
    .sort({ event_timestamp: 1, event_id: 1 })
    .limit(batchSize)
    .toArray();

  let processed = 0;
  for (const event of pending) {
    try {
      await applyProjection(db, event);
      await markProjectionProcessed(db, event);
      processed += 1;
    } catch (error) {
      await db.collection<InteractionEventDocument>("interaction_events").updateOne(
        { _id: event._id },
        { $set: { "projection.last_error": errorMessage(error) } },
      );
      // Preserve ordering; retry this event before replaying newer events.
      break;
    }
  }
  return processed;
}

/**
 * Deliver one persisted event to NiFi. MongoDB remains the durable source:
 * failed HTTP delivery leaves nifi.status=pending for the dispatch script.
 */
async function deliverToNifi(
  db: Db,
  event: InteractionEventDocument,
): Promise<void> {
  const endpoint = process.env.NIFI_INGEST_URL?.trim();
  if (!endpoint) return;

  const events = db.collection<InteractionEventDocument>("interaction_events");
  const now = new Date();
  await events.updateOne(
    { _id: event._id },
    {
      $inc: { "nifi.attempts": 1 },
      $set: { "nifi.last_attempt_at": now },
    },
  );

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(toNifiPayload(event)),
      signal: AbortSignal.timeout(4000),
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
  } catch (error) {
    // Do not fail the shop action because NiFi is temporarily unavailable.
    await events.updateOne(
      { _id: event._id },
      {
        $set: {
          "nifi.status": "pending",
          "nifi.last_error": errorMessage(error),
        },
      },
    );
  }
}

/**
 * Append a versioned event first, update its operational projection second,
 * then try HTTP delivery to NiFi. Event IDs make downstream deduplication
 * possible when NiFi retries or receives a response late.
 */
export async function recordInteraction(
  db: Db,
  input: EventInput,
): Promise<string> {
  await replayPendingInteractionProjections(db);

  const now = new Date();
  const event: InteractionEventDocument = {
    _id: new ObjectId(),
    event_id: randomUUID(),
    schema_version: 1,
    event_type: input.eventType,
    event_timestamp: now,
    user_id: input.userId,
    product_id: input.product._id,
    product: {
      name: input.product.name,
      brand: input.product.brand,
      category: input.product.category,
      price_cents: input.product.priceCents,
    },
    properties: input.properties ?? {},
    projection: { status: "pending" },
    nifi: { status: "pending", attempts: 0 },
    createdAt: now,
  };

  const events = db.collection<InteractionEventDocument>("interaction_events");
  await events.insertOne(event);

  try {
    await applyProjection(db, event);
    await markProjectionProcessed(db, event);
  } catch (error) {
    await events.updateOne(
      { _id: event._id },
      { $set: { "projection.last_error": errorMessage(error) } },
    );
    throw new Error(
      "Interaction saved to MongoDB, but its shop view could not be updated. " +
        "The pending event will be retried automatically.",
    );
  }

  await deliverToNifi(db, event);
  return event.event_id;
}

/** Counts views from the raw event stream for one catalogue page response. */
export async function getProductViewCounts(
  db: Db,
  productIds: ObjectId[],
): Promise<Map<string, number>> {
  if (productIds.length === 0) return new Map();

  const rows = await db
    .collection<InteractionEventDocument>("interaction_events")
    .aggregate<{ _id: ObjectId; count: number }>([
      {
        $match: {
          event_type: "product_view",
          product_id: { $in: productIds },
        },
      },
      { $group: { _id: "$product_id", count: { $sum: 1 } } },
    ])
    .toArray();

  return new Map(rows.map((row) => [row._id.toHexString(), row.count]));
}
