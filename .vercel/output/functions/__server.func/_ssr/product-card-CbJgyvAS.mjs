import { C as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Heart, i as ShoppingBag, r as Star } from "../_libs/lucide-react.mjs";
import { t as euros } from "./money-BvhJ8lb6.mjs";
import { t as ProductMark } from "./product-mark-CXdymi72.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/product-card-CbJgyvAS.js
var import_jsx_runtime = require_jsx_runtime();
function ProductTile({ product, busy, onWish, onCart }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-[0_1px_0_rgba(28,25,23,0.04)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/product/$id",
			params: { id: String(product.id) },
			className: "block",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductMark, {
				hue: product.hue,
				category: product.category,
				name: product.name
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-2 p-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs uppercase tracking-wide text-muted",
					children: product.brand
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/product/$id",
					params: { id: String(product.id) },
					className: "font-medium leading-snug hover:text-primary",
					children: product.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 text-sm text-star",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-3.5 fill-current" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: product.reviewCount ? product.avgRating.toFixed(1) : "—" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted",
							children: [
								"(",
								product.reviewCount,
								")"
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-auto text-lg font-semibold text-accent",
					children: euros(product.priceCents)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy,
						onClick: () => onWish(product.id),
						className: `inline-flex min-h-11 items-center justify-center gap-1 rounded-md border px-2 text-sm ${product.wished ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface hover:bg-bg"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: `size-4 ${product.wished ? "fill-current" : ""}` }), "Favori"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy,
						onClick: () => onCart(product.id, product.cartQty > 0 ? 0 : 1),
						className: "inline-flex min-h-11 items-center justify-center gap-1 rounded-md bg-primary px-2 text-sm text-primary-fg hover:opacity-90",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "size-4" }), product.cartQty > 0 ? "Retirer" : "Panier"]
					})]
				})
			]
		})]
	});
}
//#endregion
export { ProductTile as t };
