import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as listMine, c as setCartQty, l as toggleWishlist } from "./shop.functions-DEKxi7iw.mjs";
import { t as ShopShell } from "./shop-shell-CQMOUIxl.mjs";
import { t as ProductTile } from "./product-card-CbJgyvAS.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/wishlist-UucX0jSB.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function WishlistPage() {
	const [items, setItems] = (0, import_react.useState)(null);
	function reload() {
		listMine().then((data) => setItems(data.wishlist));
	}
	(0, import_react.useEffect)(() => {
		reload();
	}, []);
	async function onWish(id) {
		await toggleWishlist({ data: { productId: id } });
		setItems((prev) => prev?.filter((p) => p.id !== id) ?? null);
	}
	async function onCart(id, qty) {
		const res = await setCartQty({ data: {
			productId: id,
			qty
		} });
		setItems((prev) => prev?.map((p) => p.id === id ? {
			...p,
			cartQty: res.qty
		} : p) ?? null);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ShopShell, {
		title: "Favoris",
		children: [
			!items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted",
				children: "Chargement…"
			}),
			items && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted",
				children: "Aucun favori pour le moment."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
				children: (items ?? []).map((product) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTile, {
					product,
					onWish,
					onCart
				}, product.id))
			})
		]
	});
}
//#endregion
export { WishlistPage as component };
