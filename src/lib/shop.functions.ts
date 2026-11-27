import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";

const ADMIN_CODE = "OUSSAI-ADMIN";

export type ProductCard = {
  id: number;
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
  id: number;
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

type ProductSql = {
  id: number;
  name: string;
  brand: string;
  category: string;
  price_cents: number;
  description: string;
  hue: string;
  stock: number;
  avg_rating: number;
  review_count: number;
  wished: boolean;
  cart_qty: number;
  view_count: number;
};

function asBool(value: unknown) {
  return value === true || value === "t" || value === "true" || value === 1;
}

function mapProduct(row: ProductSql): ProductCard {
  return {
    id: Number(row.id),
    name: row.name,
    brand: row.brand,
    category: row.category,
    priceCents: Number(row.price_cents),
    description: row.description,
    hue: row.hue,
    stock: Number(row.stock),
    avgRating: Number(row.avg_rating) || 0,
    reviewCount: Number(row.review_count) || 0,
    wished: asBool(row.wished),
    cartQty: Number(row.cart_qty) || 0,
    viewCount: Number(row.view_count) || 0,
  };
}

const productSelect = `
  select
    p.id, p.name, p.brand, p.category, p.price_cents, p.description, p.hue, p.stock,
    coalesce(round(avg(r.rating)::numeric, 1), 0) as avg_rating,
    count(r.id)::int as review_count,
    exists(select 1 from wishlist w where w.product_id = p.id and w.user_id = $1) as wished,
    coalesce((select c.qty from cart_items c where c.product_id = p.id and c.user_id = $1), 0)::int as cart_qty,
    (select count(*)::int from product_views v where v.product_id = p.id) as view_count
  from products p
  left join reviews r on r.product_id = p.id
`;

export const ensureProfile = createServerFn({ method: "POST" })
  .validator((input: { displayName?: string; adminCode?: string }) => ({
    displayName: (input?.displayName ?? "").trim().slice(0, 80),
    adminCode: (input?.adminCode ?? "").trim(),
  }))
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<Profile> => {
    const sql = await getSql();
    const users = await sql<{ name: string; email: string }>`
      select name, email from "user" where id = ${context.userId} limit 1
    `;
    const account = users[0];
    const email = account?.email ?? "";
    const name = data.displayName || account?.name || email.split("@")[0] || "Client";
    const wantAdmin = data.adminCode === ADMIN_CODE;
    const existing = await sql<{ role: string; display_name: string }>`
      select role, display_name from profiles where user_id = ${context.userId}
    `;
    if (!existing[0]) {
      const role = wantAdmin ? "admin" : "customer";
      await sql`
        insert into profiles (user_id, display_name, role)
        values (${context.userId}, ${name}, ${role})
      `;
      return { userId: context.userId, displayName: name, role, email };
    }
    if (wantAdmin && existing[0].role !== "admin") {
      await sql`update profiles set role = 'admin' where user_id = ${context.userId}`;
    }
    if (data.displayName && data.displayName !== existing[0].display_name) {
      await sql`update profiles set display_name = ${name} where user_id = ${context.userId}`;
    }
    const role = wantAdmin ? "admin" : (existing[0].role === "admin" ? "admin" : "customer");
    return {
      userId: context.userId,
      displayName: data.displayName || existing[0].display_name,
      role,
      email,
    };
  });

export const getProfile = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<Profile | null> => {
    const sql = await getSql();
    const rows = await sql<{ display_name: string; role: "customer" | "admin"; email: string }>`
      select p.display_name, p.role, coalesce(u.email, '') as email
      from profiles p
      left join "user" u on u.id = p.user_id
      where p.user_id = ${context.userId}
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      userId: context.userId,
      displayName: row.display_name,
      role: row.role,
      email: row.email,
    };
  });

export const listProducts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ProductCard[]> => {
    const sql = await getSql();
    const rows = await sql.query<ProductSql>(
      `${productSelect} group by p.id order by p.id`,
      [context.userId],
    );
    return rows.map(mapProduct);
  });

export const getProduct = createServerFn({ method: "POST" })
  .validator((input: { productId: number }) => z.object({ productId: z.number().int().positive() }).parse(input))
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ product: ProductCard; reviews: ReviewRow[] } | null> => {
    const sql = await getSql();
    await sql`
      insert into product_views (user_id, product_id)
      select ${context.userId}, ${data.productId}
      where not exists (
        select 1 from product_views
        where user_id = ${context.userId}
          and product_id = ${data.productId}
          and created_at > now() - interval '30 seconds'
      )
    `;
    const rows = await sql.query<ProductSql>(
      `${productSelect} where p.id = $2 group by p.id`,
      [context.userId, data.productId],
    );
    const product = rows[0];
    if (!product) return null;
    const reviews = await sql<{
      id: number;
      rating: number;
      comment: string;
      display_name: string;
      created_at: string;
      user_id: string;
    }>`
      select r.id, r.rating, r.comment, coalesce(p.display_name, 'Client') as display_name,
             r.created_at::text as created_at, r.user_id
      from reviews r
      left join profiles p on p.user_id = r.user_id
      where r.product_id = ${data.productId}
      order by r.created_at desc
    `;
    return {
      product: mapProduct(product),
      reviews: reviews.map((r) => ({
        id: Number(r.id),
        rating: Number(r.rating),
        comment: r.comment,
        displayName: r.display_name,
        createdAt: String(r.created_at).slice(0, 10),
        mine: r.user_id === context.userId,
      })),
    };
  });

export const toggleWishlist = createServerFn({ method: "POST" })
  .validator((input: { productId: number }) => z.object({ productId: z.number().int().positive() }).parse(input))
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ wished: boolean }> => {
    const sql = await getSql();
    const found = await sql<{ product_id: number }>`
      select product_id from wishlist where user_id = ${context.userId} and product_id = ${data.productId}
    `;
    if (found[0]) {
      await sql`delete from wishlist where user_id = ${context.userId} and product_id = ${data.productId}`;
      return { wished: false };
    }
    await sql`insert into wishlist (user_id, product_id) values (${context.userId}, ${data.productId})`;
    return { wished: true };
  });

export const setCartQty = createServerFn({ method: "POST" })
  .validator((input: { productId: number; qty: number }) =>
    z.object({ productId: z.number().int().positive(), qty: z.number().int().min(0).max(12) }).parse(input),
  )
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ qty: number }> => {
    const sql = await getSql();
    if (data.qty <= 0) {
      await sql`delete from cart_items where user_id = ${context.userId} and product_id = ${data.productId}`;
      return { qty: 0 };
    }
    await sql`
      insert into cart_items (user_id, product_id, qty)
      values (${context.userId}, ${data.productId}, ${data.qty})
      on conflict (user_id, product_id) do update set qty = ${data.qty}
    `;
    return { qty: data.qty };
  });

const reviewInput = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(600),
});

export const saveReview = createServerFn({ method: "POST" })
  .validator((input: { productId: number; rating: number; comment: string }) => reviewInput.parse(input))
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const sql = await getSql();
    await sql`
      insert into reviews (user_id, product_id, rating, comment)
      values (${context.userId}, ${data.productId}, ${data.rating}, ${data.comment})
      on conflict (user_id, product_id) do update
      set rating = ${data.rating}, comment = ${data.comment}, created_at = now()
    `;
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

async function requireAdmin(userId: string) {
  const sql = await getSql();
  const rows = await sql<{ role: string }>`select role from profiles where user_id = ${userId}`;
  if (rows[0]?.role !== "admin") throw new Error("Réservé à l'administrateur");
  return sql;
}

export const createProduct = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof productInput>) => productInput.parse(input))
  .middleware([authMiddleware])
  .handler(async ({ context, data }): Promise<{ id: number }> => {
    const sql = await requireAdmin(context.userId);
    const rows = await sql<{ id: number }>`
      insert into products (name, brand, category, price_cents, description, hue, stock, created_by)
      values (
        ${data.name}, ${data.brand}, ${data.category}, ${Math.round(data.priceEuros * 100)},
        ${data.description}, ${data.hue}, ${data.stock}, ${context.userId}
      )
      returning id
    `;
    return { id: Number(rows[0]?.id) };
  });

export const listMine = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ wishlist: ProductCard[]; cart: ProductCard[] }> => {
    const sql = await getSql();
    const wishlist = await sql.query<ProductSql>(
      `${productSelect} where exists (select 1 from wishlist w where w.product_id = p.id and w.user_id = $1) group by p.id order by p.id`,
      [context.userId],
    );
    const cart = await sql.query<ProductSql>(
      `${productSelect} where exists (select 1 from cart_items c where c.product_id = p.id and c.user_id = $1) group by p.id order by p.id`,
      [context.userId],
    );
    return { wishlist: wishlist.map(mapProduct), cart: cart.map(mapProduct) };
  });
