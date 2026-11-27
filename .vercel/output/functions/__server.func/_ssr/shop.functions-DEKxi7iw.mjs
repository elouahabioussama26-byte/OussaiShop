import { a as getServerFnById, i as TSS_SERVER_FUNCTION, r as createServerFn } from "./ssr.mjs";
import { t as authMiddleware } from "./middleware-B6vXjqYH.mjs";
import { cn as _enum, gn as object, hn as number, yn as string } from "../_libs/@better-auth/core+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shop.functions-DEKxi7iw.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var ensureProfile = createServerFn({ method: "POST" }).validator((input) => ({
	displayName: (input?.displayName ?? "").trim().slice(0, 80),
	adminCode: (input?.adminCode ?? "").trim()
})).middleware([authMiddleware]).handler(createSsrRpc("606b6df5de681208e32aedae5122e7c421c57b7b28734c6ee5e21224499653b1"));
var getProfile = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(createSsrRpc("7dc967454c7353907ffc7e19c0fa33bf6bb2972a5d85df3fc7cc97203da6078f"));
var listProducts = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(createSsrRpc("33d4a1191b9abd2d037a2654c3a135c5c598f43ed020d73a1fcc3faa561a9238"));
var getProduct = createServerFn({ method: "POST" }).validator((input) => object({ productId: number().int().positive() }).parse(input)).middleware([authMiddleware]).handler(createSsrRpc("efa9437fe30eb9ca917623d47c09585b7a1971a47b7699f7c2e726a597367236"));
var toggleWishlist = createServerFn({ method: "POST" }).validator((input) => object({ productId: number().int().positive() }).parse(input)).middleware([authMiddleware]).handler(createSsrRpc("2d167cbbd13f763cfafe7d26a5ee2e7728bbad777357bcdda264f164abaf23aa"));
var setCartQty = createServerFn({ method: "POST" }).validator((input) => object({
	productId: number().int().positive(),
	qty: number().int().min(0).max(12)
}).parse(input)).middleware([authMiddleware]).handler(createSsrRpc("7894b8d19f369f85e247475bbfb560f2c35acc70c3ee5a6050880ce67931ee7f"));
var reviewInput = object({
	productId: number().int().positive(),
	rating: number().int().min(1).max(5),
	comment: string().trim().max(600)
});
var saveReview = createServerFn({ method: "POST" }).validator((input) => reviewInput.parse(input)).middleware([authMiddleware]).handler(createSsrRpc("74f3218f63da507620596d4b898791c99c49772da857a5145d2fcbb2b2efb3c0"));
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
var createProduct = createServerFn({ method: "POST" }).validator((input) => productInput.parse(input)).middleware([authMiddleware]).handler(createSsrRpc("20577393a952adb1792dd7f107739780979bd171f62dca71b2ef1f267f4e001d"));
var listMine = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(createSsrRpc("20e9af3bbc9fc6211356a3d7fbd88d7885aadc6ee197880cee367218aa2221fd"));
//#endregion
export { listMine as a, setCartQty as c, getProfile as i, toggleWishlist as l, ensureProfile as n, listProducts as o, getProduct as r, saveReview as s, createProduct as t };
