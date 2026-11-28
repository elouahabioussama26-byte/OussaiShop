# OussaiShop — MongoDB model for the Big Data event source

## 1. Application responsibility

OussaiShop is the operational e-commerce application and the producer of interaction data. It is intentionally limited to:

- Viewing a product.
- Adding/removing a product from favourites.
- Adding, changing or removing a product in the cart.
- Submitting or updating a product review/rating.

The application does not implement NiFi, HDFS, Pig, Spark, Hive, MapReduce or MLlib. Its responsibility is to persist valid shop state and expose a consistent event stream for the separate Big Data pipeline.

## 2. MongoDB connection

For the local Docker MongoDB container published on host port 27017:

~~~env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=oussaishop
~~~

The server loads .env through dotenv. For a hosted deployment, use a reachable MongoDB URI; 127.0.0.1 only refers to the machine running the application.

## 3. Collections and modelling choices

### Authentication collections (Better Auth)

Better Auth owns the identity and session collections:

| Collection | Purpose |
| --- | --- |
| user | User account, name and email |
| account | Password credential or OAuth account |
| session | Login sessions |
| verification | Verification records |

The profiles collection stores the shop display name and customer/admin role. A user identifier always comes from the verified server session, not from a client-supplied user_id.

### products — product catalogue

Products are independent documents. A product can be referenced by many users and many interaction events, so the catalogue is not embedded inside user documents.

~~~js
{
  _id: ObjectId("..."),
  name: "Run Aero 2",
  brand: "Oussai Sport",
  category: "Sport",
  priceCents: 8990,
  description: "...",
  image: {
    url: "https://images.unsplash.com/photo-...?auto=format&fit=crop&w=1000&q=82",
    alt: "Photo illustrative du produit"
  },
  hue: "forest",
  stock: 40,
  isActive: true,
  createdBy: "user-id",
  createdAt: ISODate(),
  updatedAt: ISODate()
}
~~~

The demo catalogue contains 200 products: 50 each in Sport, Maison, Mode and Électronique. Each seeded product stores an image object (`image.url` and `image.alt`) in its MongoDB document. Records are inserted or refreshed idempotently by their unique `seedKey` during database initialization. Image files are served by Unsplash; MongoDB stores their URL and alt text. Products created from the admin page continue to use the existing fallback artwork until an image is added. The administrator can add, edit and remove products from three tabs in `/admin`. Product changes are validated and written by authenticated server functions. The server stores the product image under `image.url` (external URL or a PNG/JPEG/WebP data URL for uploaded images) and `image.alt`. Uploaded images are limited to 500 KB. Editing demo products persists because the demo seed inserts only missing documents and does not overwrite existing records. Product removal sets `isActive: false` rather than physically deleting the document, preserving references from carts, wishlists and interaction history.

### wishlists — current favourite state

One document represents the current favourite state for one user/product pair.

~~~js
{
  userId: "authenticated-user-id",
  productId: ObjectId("..."),
  isActive: true,
  createdAt: ISODate(),
  updatedAt: ISODate(),
  lastEventId: "uuid"
}
~~~

Removing a favourite sets isActive to false instead of deleting the document. Older documents without isActive are treated as active. The unique index on userId + productId prevents duplicate entries.

### cart_items — current cart state

One document represents the current quantity for one user/product pair.

~~~js
{
  userId: "authenticated-user-id",
  productId: ObjectId("..."),
  qty: 2,
  createdAt: ISODate(),
  updatedAt: ISODate(),
  lastEventId: "uuid"
}
~~~

A quantity of zero means that the item was removed. The UI only displays rows where qty > 0. The API validates the requested quantity and checks it against the available stock. Cart entries do not reserve or decrement inventory.

### reviews — current review state

One document represents the latest review of one product by one user.

~~~js
{
  userId: "authenticated-user-id",
  productId: ObjectId("..."),
  rating: 5,
  comment: "Très bon produit.",
  createdAt: ISODate(),
  updatedAt: ISODate(),
  lastEventId: "uuid"
}
~~~

A unique index on userId + productId enforces one current review per customer and product. A later submission updates the current review. The event history still retains creation, update and deletion actions. When its owner deletes a review, the projection is retained as a tombstone with `isDeleted: true`; product review lists and rating aggregates exclude it. Keeping the tombstone and ordering it by `updatedAt` / `lastEventId` prevents an older pending event from restoring the deleted review.

### interaction_events — append-only interaction history and NiFi outbox

This is the important collection for the Big Data project. Every product view or successful state-changing interaction creates a new event document. Events are not overwritten when a user changes their mind.

Example event as stored in MongoDB:

~~~js
{
  _id: ObjectId("..."),
  event_id: "d28d9d7e-...",
  schema_version: 1,
  event_type: "cart_item_added",
  event_timestamp: ISODate("2026-11-28T10:30:00.000Z"),
  user_id: "authenticated-user-id",
  product_id: ObjectId("..."),
  product: {
    name: "Run Aero 2",
    brand: "Oussai Sport",
    category: "Sport",
    price_cents: 8990
  },
  properties: {
    previous_qty: 0,
    quantity: 1
  },
  projection: {
    status: "processed",
    processed_at: ISODate("...")
  },
  nifi: {
    status: "pending",
    attempts: 0
  },
  createdAt: ISODate("...")
}
~~~

The projection object tracks whether the corresponding current-state document (wishlists, cart_items or reviews) has been updated. The event is inserted first, then the projection is applied. A failed projection remains pending and is retried during later shop reads/interactions. Event ordering uses the event timestamp and event ID so replaying an older event does not overwrite a newer state.

The nifi object is delivery metadata for the outbox. It is not included in the JSON event sent to NiFi.

## 4. Event contract sent to NiFi

The server sends one JSON object per HTTP POST. The JSON payload uses a stable, versioned schema:

~~~json
{
  "event_id": "d28d9d7e-...",
  "schema_version": 1,
  "event_type": "cart_item_added",
  "event_timestamp": "2026-11-28T10:30:00.000Z",
  "user_id": "authenticated-user-id",
  "product_id": "6748f0...",
  "product": {
    "name": "Run Aero 2",
    "brand": "Oussai Sport",
    "category": "Sport",
    "price_cents": 8990
  },
  "properties": {
    "previous_qty": 0,
    "quantity": 1
  }
}
~~~

product_id is an ObjectId in MongoDB and a hexadecimal string in the HTTP JSON payload. event_timestamp is an ISO-8601 UTC timestamp. The event does not include the user's email or display name.

Supported event types:

| User action | event_type | Example properties |
| --- | --- | --- |
| Open product detail | product_view | { "source": "product_detail" } |
| Add to favourites | wishlist_added | { "action": "add" } |
| Remove from favourites | wishlist_removed | { "action": "remove" } |
| Add to cart | cart_item_added | { "previous_qty": 0, "quantity": 1 } |
| Change cart quantity | cart_item_quantity_changed | { "previous_qty": 1, "quantity": 2 } |
| Remove from cart | cart_item_removed | { "previous_qty": 1, "quantity": 0 } |
| First review | review_created | { "rating": 5, "comment": "..." } |
| Update review | review_updated | { "rating": 4, "comment": "..." } |
| Delete own review | review_deleted | {} |

Every event receives a new event_id. Spark/Pig can use it as the deduplication key. Repeated product visits are intentionally captured as separate views; any analytical de-duplication policy belongs to the downstream processing layer.

## 5. NiFi delivery

Configure the NiFi ListenHTTP processor first: its listening port and context path determine the final URL. Then set the same URL in the application's server-side .env:

~~~env
NIFI_INGEST_URL=http://127.0.0.1:8081/oussaishop-events
NIFI_BATCH_SIZE=100
~~~

The URL above is an example only; replace the port and path with the values configured in your NiFi processor. The browser never calls NiFi directly. The application server sends the JSON after persisting the event and updating the shop's current-state projection.

- nifi.status = "sent" means NiFi returned a successful 2xx response.
- nifi.status = "pending" means delivery has not happened or needs retrying.
- If NIFI_INGEST_URL is absent, the shop still stores events in MongoDB and leaves them pending.

Retry pending events after NiFi becomes available:

~~~bash
npm run events:dispatch
~~~

The dispatcher sends up to NIFI_BATCH_SIZE pending events in timestamp order. Delivery is at least once, not exactly once: a network timeout can happen after NiFi accepted a request but before the shop received its response. Keep event_id and deduplicate downstream in NiFi/Spark.

## 6. Indexes

The application creates these indexes when it initializes MongoDB:

- products: unique sparse seedKey; catalogue index on isActive, category, createdAt.
- wishlists: unique userId, productId.
- cart_items: unique userId, productId.
- reviews: unique userId, productId; query index on productId, createdAt.
- interaction_events: unique event_id; indexes on event_type + event_timestamp, product_id + event_timestamp, user_id + event_type + event_timestamp, and projection/NiFi delivery state.

The old product_views collection is retained for compatibility with records created by the earlier prototype. New product-view events are stored in interaction_events and view totals are read from that event history.

## 7. Administrator account and security

The application has one pre-provisioned administrator account. Public registration creates customer accounts only; the registration form has no administrator key or role field.

- Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME` in the private local `.env` file.
- Start the app, then run `npm run admin:seed` in another terminal. The script creates the Better Auth email/password account if it does not exist. If the email already exists, it first verifies the supplied password through Better Auth before assigning admin privileges.
- The script stores the administrator's Better Auth user ID in `app_settings` under `admin_account`. A profile is an admin only when its authenticated user ID matches this server-side record. An email address or client request cannot grant the role.
- The seeding command is idempotent for the configured administrator. It does not print or store the password in MongoDB; Better Auth stores the password credential using its normal password-hashing implementation.
- Keep `.env` out of Git. Do not use a public/shared password: set a unique password and change it if it has been exposed.
- All shop actions run through Better Auth session middleware. `user_id` comes from the verified server session, customers can modify only their own wishlist/cart/review, and product stock/input fields are validated on the server.
- Admin product creation and logical product deletion are protected by the server-side role check.
- Customers can delete only their own review. The `review_deleted` event updates a timestamp-ordered MongoDB tombstone, so an older replay cannot restore a deleted review. Review lists and rating aggregates ignore deleted tombstones.
- The old `ADMIN_BOOTSTRAP_TOKEN` / `admin_bootstrap` mechanism is no longer used; the seed script removes its old settings record after successful provisioning.
- The local standalone MongoDB instance is used without multi-document transactions. The event log is the durable interaction record; the shop collections are query-friendly current-state projections.
- HDFS, NiFi, Pig/Spark, Hive, MapReduce and Spark MLlib remain separate pipeline components; they are not run inside the e-commerce application.

Google sign-in is federated through the Grok OAuth broker. The baked preview OAuth client accepts the live-preview callback hosts (`*.grok-sandbox.com`); local `localhost:8080` testing needs a broker client configured for the exact callback `http://127.0.0.1:8080/api/auth/oauth2/callback/grok-google` and its server-side `GROK_AUTH_CLIENT_ID` / `GROK_AUTH_CLIENT_SECRET` values. Adding a Google button to the registration page does not bypass that broker allowlist.

## 8. Local setup

1. Ensure the Docker MongoDB container publishes port 27017.
2. Copy `.env.example` to `.env`, keep the local MongoDB URI, and set a private `ADMIN_PASSWORD`.
3. Set `NIFI_INGEST_URL` only after configuring the NiFi ListenHTTP processor.
4. Run `npm install` if dependencies have changed.
5. Start the app with `npm run dev`.
6. In a second terminal, run `npm run admin:seed` once to provision the fixed administrator account.
7. Use the product detail, favourites, cart and review actions; inspect the new documents with:

~~~javascript
use oussaishop
db.interaction_events.find().sort({ event_timestamp: -1 }).limit(10).pretty()
db.interaction_events.countDocuments({ "nifi.status": "pending" })
db.interaction_events.countDocuments({ "nifi.status": "sent" })
~~~
