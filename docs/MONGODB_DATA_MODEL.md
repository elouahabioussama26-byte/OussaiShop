# OussaiShop — MongoDB data model

## Connection

The application uses the database named `oussaishop`.

For the existing local Docker container published on host port `27017`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=oussaishop
```

The server loads local `.env` values through `dotenv`. Copy `.env.example` to `.env`, then set `ADMIN_BOOTSTRAP_TOKEN` to a long random secret (at least 32 characters). Keep it private and never commit `.env`.

A deployed server cannot connect to `127.0.0.1` on your laptop. For Vercel or another hosted environment, set `MONGODB_URI` to a MongoDB Atlas or other network-accessible MongoDB connection string in the server environment settings.

## Collections

Better Auth manages its own identity collections:

| Collection | Purpose | Important fields |
| --- | --- | --- |
| `user` | Registered account | `_id`, `name`, `email`, `emailVerified`, `image` |
| `session` | Active login sessions | `_id`, `userId`, `token`, `expiresAt` |
| `account` | Password and OAuth account credentials | `_id`, `userId`, `providerId`, `password`, OAuth tokens |
| `verification` | Email and provider verification records | `_id`, `identifier`, `value`, `expiresAt` |

The shop owns these collections:

### `profiles`

One profile per authenticated Better Auth user. The profile document uses the verified user ID as its MongoDB `_id`.

```js
{
  _id: "better-auth-user-id",
  userId: "better-auth-user-id",
  email: "customer@example.com",
  displayName: "Customer",
  role: "customer", // "customer" | "admin"
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

The client cannot submit a role. The first authenticated account that supplies the server-configured `ADMIN_BOOTSTRAP_TOKEN` can atomically claim the one-time administrator bootstrap. The SHA-256 token digest and consumption timestamp are stored in `app_settings`; subsequent attempts cannot create another administrator through registration. The token itself is never stored in MongoDB.

### `app_settings`

Stores the one-time administrator bootstrap digest and consumption record. The bootstrap token is never stored in plaintext:

```js
{
  _id: "admin_bootstrap",
  secretHash: "<sha256-hex-digest>",
  usedAt: ISODate(),
  usedBy: "better-auth-user-id"
}
```

### `products`

Products are independent documents so the shop can filter and sort the catalogue without embedding an unbounded product list in a user document.

```js
{
  _id: ObjectId(),
  name: "Run Aero 2",
  brand: "Oussai Sport",
  category: "Sport",
  priceCents: 8990,
  description: "...",
  hue: "forest",
  stock: 40,
  views: 0,
  isActive: true,
  createdBy: "admin-user-id",
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

The initial 12 catalogue items from the existing app are inserted idempotently on first shop database initialization. New products published from the admin page are normal MongoDB product documents.

### `wishlists`

One document per user/product pair:

```js
{
  userId: "better-auth-user-id",
  productId: ObjectId("..."),
  createdAt: ISODate()
}
```

A unique compound index on `{ userId: 1, productId: 1 }` prevents duplicate favourites.

### `cart_items`

One document per user/product pair:

```js
{
  userId: "better-auth-user-id",
  productId: ObjectId("..."),
  qty: 2,
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

The API validates quantities and rejects a quantity greater than the product's current stock. Cart entries do not reserve stock; checkout/inventory reservation is a separate business workflow.

### `reviews`

Reviews are separate documents rather than an embedded array on each product. This keeps product documents bounded and supports product-level aggregation.

```js
{
  _id: ObjectId(),
  userId: "better-auth-user-id",
  productId: ObjectId("..."),
  rating: 5,
  comment: "Très bon produit.",
  createdAt: ISODate(),
  updatedAt: ISODate()
}
```

A unique compound index on `{ userId: 1, productId: 1 }` means each customer has one editable review per product. Average rating and review count are calculated from the reviews collection.

### `product_views`

A small per-user/product time bucket prevents repeatedly refreshing a product page from inflating view counts. A unique compound index on `{ userId: 1, productId: 1, bucket: 1 }` allows at most one counted view per user every 30 seconds. A TTL index removes old bucket documents; the lifetime view counter remains on the product document.

## Indexes

The application creates the shop indexes when it first connects:

- `products`: unique sparse `seedKey`; catalogue index on `isActive, category, createdAt`.
- `wishlists`: unique `userId, productId`.
- `cart_items`: unique `userId, productId`.
- `reviews`: unique `userId, productId`; query index on `productId, createdAt`.
- `product_views`: unique `userId, productId, bucket`; TTL index on `viewedAt`.

Better Auth creates indexes for its own collections, including unique email and session-token indexes.

## Security boundaries

- Every shop server function runs behind the Better Auth middleware.
- `userId`, email and display name come from the verified server session, never from a request body.
- Customers can only modify their own favourites, cart entries and review.
- Admin authorization is checked again in the server function that creates a product; hiding the admin page is not the security boundary.
- The local standalone MongoDB connection does not enable multi-document transactions. The current shop writes are designed around single-document updates and unique indexes.

## Local setup

1. Ensure the existing Docker MongoDB container is running and publishes host port `27017`.
2. Copy `.env.example` to `.env` and configure `ADMIN_BOOTSTRAP_TOKEN`.
3. Run `npm install` once to install MongoDB/Better Auth adapter dependencies and synchronize `package-lock.json`.
4. Start the app with `npm run dev`.
5. Register with the one-time `ADMIN_BOOTSTRAP_TOKEN` to claim the first administrator account and access `/admin`. Other registrations receive the customer role automatically.

Do not commit `.env`; it contains environment-specific connection details and secrets.
