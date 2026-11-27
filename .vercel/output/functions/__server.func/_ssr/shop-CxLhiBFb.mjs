import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as setCartQty, l as toggleWishlist, o as listProducts } from "./shop.functions-DEKxi7iw.mjs";
import { t as ShopShell } from "./shop-shell-CQMOUIxl.mjs";
import { t as ProductTile } from "./product-card-CbJgyvAS.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shop-CxLhiBFb.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ShopPage() {
	const [items, setItems] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)("Tous");
	const [q, setQ] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		listProducts().then(setItems).catch(() => setError("Impossible de charger les produits."));
	}, []);
	const categories = (0, import_react.useMemo)(() => {
		return ["Tous", ...new Set((items ?? []).map((p) => p.category))];
	}, [items]);
	const visible = (items ?? []).filter((p) => {
		const okCat = category === "Tous" || p.category === category;
		const okQ = !q || `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase());
		return okCat && okQ;
	});
	async function onWish(id) {
		setBusy(true);
		try {
			const res = await toggleWishlist({ data: { productId: id } });
			setItems((prev) => prev?.map((p) => p.id === id ? {
				...p,
				wished: res.wished
			} : p) ?? null);
		} finally {
			setBusy(false);
		}
	}
	async function onCart(id, qty) {
		setBusy(true);
		try {
			const res = await setCartQty({ data: {
				productId: id,
				qty
			} });
			setItems((prev) => prev?.map((p) => p.id === id ? {
				...p,
				cartQty: res.qty
			} : p) ?? null);
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ShopShell, {
		title: "Produits",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5 flex flex-col gap-3 sm:flex-row sm:items-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: q,
					onChange: (e) => setQ(e.target.value),
					placeholder: "Rechercher",
					className: "min-h-11 flex-1 rounded-md border border-line bg-surface px-3"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2 overflow-x-auto",
					children: categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setCategory(c),
						className: `min-h-11 shrink-0 rounded-full px-4 text-sm ${category === c ? "bg-primary text-primary-fg" : "border border-line bg-surface"}`,
						children: c
					}, c))
				})]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-danger",
				children: error
			}),
			!items && !error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted",
				children: "Chargement du catalogue…"
			}),
			items && visible.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted",
				children: "Aucun produit pour cette recherche."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
				children: visible.map((product) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductTile, {
					product,
					busy,
					onWish,
					onCart
				}, product.id))
			})
		]
	});
}
//#endregion
export { ShopPage as component };
