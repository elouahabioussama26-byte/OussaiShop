import { i as TSS_SERVER_FUNCTION, r as createServerFn } from "./ssr.mjs";
import { t as authMiddleware } from "./middleware-B6vXjqYH.mjs";
import { cn as _enum, gn as object, hn as number, yn as string } from "../_libs/@better-auth/core+[...].mjs";
import { r as getSql } from "./db-BossWgMW.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shop.functions-BiyRd-wa.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var ADMIN_CODE = "OUSSAI-ADMIN";
function asBool(value) {
	return value === true || value === "t" || value === "true" || value === 1;
}
function mapProduct(row) {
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
		viewCount: Number(row.view_count) || 0
	};
}
var productSelect = `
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
var ensureProfile_createServerFn_handler = createServerRpc({
	id: "606b6df5de681208e32aedae5122e7c421c57b7b28734c6ee5e21224499653b1",
	name: "ensureProfile",
	filename: "src/lib/shop.functions.ts"
}, (opts) => ensureProfile.__executeServer(opts));
var ensureProfile = createServerFn({ method: "POST" }).validator((input) => ({
	displayName: (input?.displayName ?? "").trim().slice(0, 80),
	adminCode: (input?.adminCode ?? "").trim()
})).middleware([authMiddleware]).handler(ensureProfile_createServerFn_handler, async ({ context, data }) => {
	const sql = await getSql();
	const account = (await sql`
      select name, email from "user" where id = ${context.userId} limit 1
    `)[0];
	const email = account?.email ?? "";
	const name = data.displayName || account?.name || email.split("@")[0] || "Client";
	const wantAdmin = data.adminCode === ADMIN_CODE;
	const existing = await sql`
      select role, display_name from profiles where user_id = ${context.userId}
    `;
	if (!existing[0]) {
		const role = wantAdmin ? "admin" : "customer";
		await sql`
        insert into profiles (user_id, display_name, role)
        values (${context.userId}, ${name}, ${role})
      `;
		return {
			userId: context.userId,
			displayName: name,
			role,
			email
		};
	}
	if (wantAdmin && existing[0].role !== "admin") await sql`update profiles set role = 'admin' where user_id = ${context.userId}`;
	if (data.displayName && data.displayName !== existing[0].display_name) await sql`update profiles set display_name = ${name} where user_id = ${context.userId}`;
	const role = wantAdmin ? "admin" : existing[0].role === "admin" ? "admin" : "customer";
	return {
		userId: context.userId,
		displayName: data.displayName || existing[0].display_name,
		role,
		email
	};
});
var getProfile_createServerFn_handler = createServerRpc({
	id: "7dc967454c7353907ffc7e19c0fa33bf6bb2972a5d85df3fc7cc97203da6078f",
	name: "getProfile",
	filename: "src/lib/shop.functions.ts"
}, (opts) => getProfile.__executeServer(opts));
var getProfile = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(getProfile_createServerFn_handler, async ({ context }) => {
	const row = (await (await getSql())`
      select p.display_name, p.role, coalesce(u.email, '') as email
      from profiles p
      left join "user" u on u.id = p.user_id
      where p.user_id = ${context.userId}
    `)[0];
	if (!row) return null;
	return {
		userId: context.userId,
		displayName: row.display_name,
		role: row.role,
		email: row.email
	};
});
var listProducts_createServerFn_handler = createServerRpc({
	id: "33d4a1191b9abd2d037a2654c3a135c5c598f43ed020d73a1fcc3faa561a9238",
	name: "listProducts",
	filename: "src/lib/shop.functions.ts"
}, (opts) => listProducts.__executeServer(opts));
var listProducts = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(listProducts_createServerFn_handler, async ({ context }) => {
	return (await (await getSql()).query(`${productSelect} group by p.id order by p.id`, [context.userId])).map(mapProduct);
});
var getProduct_createServerFn_handler = createServerRpc({
	id: "efa9437fe30eb9ca917623d47c09585b7a1971a47b7699f7c2e726a597367236",
	name: "getProduct",
	filename: "src/lib/shop.functions.ts"
}, (opts) => getProduct.__executeServer(opts));
var getProduct = createServerFn({ method: "POST" }).validator((input) => object({ productId: number().int().positive() }).parse(input)).middleware([authMiddleware]).handler(getProduct_createServerFn_handler, async ({ context, data }) => {
	const sql = await getSql();
	await sql`
      insert into product_views (user_id, product_id)
      values (${context.userId}, ${data.productId})
    `;
	const product = (await sql.query(`${productSelect} where p.id = $2 group by p.id`, [context.userId, data.productId]))[0];
	if (!product) return null;
	const reviews = await sql`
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
			mine: r.user_id === context.userId
		}))
	};
});
var toggleWishlist_createServerFn_handler = createServerRpc({
	id: "2d167cbbd13f763cfafe7d26a5ee2e7728bbad777357bcdda264f164abaf23aa",
	name: "toggleWishlist",
	filename: "src/lib/shop.functions.ts"
}, (opts) => toggleWishlist.__executeServer(opts));
var toggleWishlist = createServerFn({ method: "POST" }).validator((input) => object({ productId: number().int().positive() }).parse(input)).middleware([authMiddleware]).handler(toggleWishlist_createServerFn_handler, async ({ context, data }) => {
	const sql = await getSql();
	if ((await sql`
      select product_id from wishlist where user_id = ${context.userId} and product_id = ${data.productId}
    `)[0]) {
		await sql`delete from wishlist where user_id = ${context.userId} and product_id = ${data.productId}`;
		return { wished: false };
	}
	await sql`insert into wishlist (user_id, product_id) values (${context.userId}, ${data.productId})`;
	return { wished: true };
});
var setCartQty_createServerFn_handler = createServerRpc({
	id: "7894b8d19f369f85e247475bbfb560f2c35acc70c3ee5a6050880ce67931ee7f",
	name: "setCartQty",
	filename: "src/lib/shop.functions.ts"
}, (opts) => setCartQty.__executeServer(opts));
var setCartQty = createServerFn({ method: "POST" }).validator((input) => object({
	productId: number().int().positive(),
	qty: number().int().min(0).max(12)
}).parse(input)).middleware([authMiddleware]).handler(setCartQty_createServerFn_handler, async ({ context, data }) => {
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
var reviewInput = object({
	productId: number().int().positive(),
	rating: number().int().min(1).max(5),
	comment: string().trim().max(600)
});
var saveReview_createServerFn_handler = createServerRpc({
	id: "74f3218f63da507620596d4b898791c99c49772da857a5145d2fcbb2b2efb3c0",
	name: "saveReview",
	filename: "src/lib/shop.functions.ts"
}, (opts) => saveReview.__executeServer(opts));
var saveReview = createServerFn({ method: "POST" }).validator((input) => reviewInput.parse(input)).middleware([authMiddleware]).handler(saveReview_createServerFn_handler, async ({ context, data }) => {
	await (await getSql())`
      insert into reviews (user_id, product_id, rating, comment)
      values (${context.userId}, ${data.productId}, ${data.rating}, ${data.comment})
      on conflict (user_id, product_id) do update
      set rating = ${data.rating}, comment = ${data.comment}, created_at = now()
    `;
	return { ok: true };
});
var productInput = object({
	name: string().trim().min(2).max(80),
	brand: string().trim().min(2).max(40),
	category: _enum([
		"Sport",
		"Maison",
		"Électronique",
		"Mode"
	]),
	priceEuros: number().positive().max(9999),
	description: string().trim().min(8).max(500),
	stock: number().int().min(0).max(999),
	hue: _enum([
		"forest",
		"sand",
		"ink",
		"clay"
	])
});
async function requireAdmin(userId) {
	const sql = await getSql();
	if ((await sql`select role from profiles where user_id = ${userId}`)[0]?.role !== "admin") throw new Error("Réservé à l'administrateur");
	return sql;
}
var createProduct_createServerFn_handler = createServerRpc({
	id: "20577393a952adb1792dd7f107739780979bd171f62dca71b2ef1f267f4e001d",
	name: "createProduct",
	filename: "src/lib/shop.functions.ts"
}, (opts) => createProduct.__executeServer(opts));
var createProduct = createServerFn({ method: "POST" }).validator((input) => productInput.parse(input)).middleware([authMiddleware]).handler(createProduct_createServerFn_handler, async ({ context, data }) => {
	const rows = await (await requireAdmin(context.userId))`
      insert into products (name, brand, category, price_cents, description, hue, stock, created_by)
      values (
        ${data.name}, ${data.brand}, ${data.category}, ${Math.round(data.priceEuros * 100)},
        ${data.description}, ${data.hue}, ${data.stock}, ${context.userId}
      )
      returning id
    `;
	return { id: Number(rows[0]?.id) };
});
var listMine_createServerFn_handler = createServerRpc({
	id: "20e9af3bbc9fc6211356a3d7fbd88d7885aadc6ee197880cee367218aa2221fd",
	name: "listMine",
	filename: "src/lib/shop.functions.ts"
}, (opts) => listMine.__executeServer(opts));
var listMine = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(listMine_createServerFn_handler, async ({ context }) => {
	const sql = await getSql();
	const wishlist = await sql.query(`${productSelect} where exists (select 1 from wishlist w where w.product_id = p.id and w.user_id = $1) group by p.id order by p.id`, [context.userId]);
	const cart = await sql.query(`${productSelect} where exists (select 1 from cart_items c where c.product_id = p.id and c.user_id = $1) group by p.id order by p.id`, [context.userId]);
	return {
		wishlist: wishlist.map(mapProduct),
		cart: cart.map(mapProduct)
	};
});
//#endregion
export { createProduct_createServerFn_handler, ensureProfile_createServerFn_handler, getProduct_createServerFn_handler, getProfile_createServerFn_handler, listMine_createServerFn_handler, listProducts_createServerFn_handler, saveReview_createServerFn_handler, setCartQty_createServerFn_handler, toggleWishlist_createServerFn_handler };
