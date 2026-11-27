import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as listMine, c as setCartQty } from "./shop.functions-DEKxi7iw.mjs";
import { t as ShopShell } from "./shop-shell-CQMOUIxl.mjs";
import { t as euros } from "./money-BvhJ8lb6.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/cart-CSvhZnnp.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function CartPage() {
	const [items, setItems] = (0, import_react.useState)(null);
	function reload() {
		listMine().then((data) => setItems(data.cart));
	}
	(0, import_react.useEffect)(() => {
		reload();
	}, []);
	async function change(id, qty) {
		await setCartQty({ data: {
			productId: id,
			qty
		} });
		reload();
	}
	const total = (items ?? []).reduce((sum, p) => sum + p.priceCents * p.cartQty, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ShopShell, {
		title: "Panier",
		children: [
			!items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted",
				children: "Chargement…"
			}),
			items && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-muted",
				children: ["Le panier est vide. ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/shop",
					className: "text-primary underline",
					children: "Voir les produits"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "space-y-3",
				children: (items ?? []).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/product/$id",
								params: { id: String(p.id) },
								className: "font-medium hover:text-primary",
								children: p.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: euros(p.priceCents)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "size-11 rounded-md border border-line",
									onClick: () => change(p.id, p.cartQty - 1),
									children: "−"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-6 text-center",
									children: p.cartQty
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "size-11 rounded-md border border-line",
									onClick: () => change(p.id, p.cartQty + 1),
									children: "+"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "w-24 text-right font-medium",
							children: euros(p.priceCents * p.cartQty)
						})
					]
				}, p.id))
			}),
			items && items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-6 text-right text-xl",
				children: ["Total ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-accent",
					children: euros(total)
				})]
			})
		]
	});
}
//#endregion
export { CartPage as component };
