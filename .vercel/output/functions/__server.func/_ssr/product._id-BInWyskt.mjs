import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as setCartQty, l as toggleWishlist, r as getProduct, s as saveReview } from "./shop.functions-DEKxi7iw.mjs";
import { a as Heart, r as Star } from "../_libs/lucide-react.mjs";
import { t as ShopShell } from "./shop-shell-CQMOUIxl.mjs";
import { t as euros } from "./money-BvhJ8lb6.mjs";
import { n as Route$1 } from "./router-DYuU5gEJ.mjs";
import { t as ProductMark } from "./product-mark-CXdymi72.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/product._id-BInWyskt.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ProductPage() {
	const { id } = Route$1.useParams();
	const [product, setProduct] = (0, import_react.useState)(null);
	const [reviews, setReviews] = (0, import_react.useState)([]);
	const [error, setError] = (0, import_react.useState)("");
	const [rating, setRating] = (0, import_react.useState)(5);
	const [comment, setComment] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	async function load() {
		const data = await getProduct({ data: { productId: Number(id) } });
		if (!data) {
			setError("Produit introuvable.");
			return;
		}
		setProduct(data.product);
		setReviews(data.reviews);
		const mine = data.reviews.find((r) => r.mine);
		if (mine) {
			setRating(mine.rating);
			setComment(mine.comment);
		}
	}
	(0, import_react.useEffect)(() => {
		load().catch(() => setError("Impossible d'ouvrir ce produit."));
	}, [id]);
	async function wish() {
		if (!product) return;
		setBusy(true);
		const res = await toggleWishlist({ data: { productId: product.id } });
		setProduct({
			...product,
			wished: res.wished
		});
		setBusy(false);
	}
	async function cart(qty) {
		if (!product) return;
		setBusy(true);
		const res = await setCartQty({ data: {
			productId: product.id,
			qty
		} });
		setProduct({
			...product,
			cartQty: res.qty
		});
		setBusy(false);
	}
	async function review(e) {
		e.preventDefault();
		if (!product) return;
		setBusy(true);
		await saveReview({ data: {
			productId: product.id,
			rating,
			comment
		} });
		await load();
		setBusy(false);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ShopShell, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/shop",
			className: "text-sm text-primary",
			children: "Retour aux produits"
		}),
		error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-4 text-danger",
			children: error
		}),
		!product && !error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-6 text-muted",
			children: "Chargement…"
		}),
		product && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 grid gap-8 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductMark, {
				hue: product.hue,
				category: product.category,
				name: product.name,
				large: true
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm uppercase tracking-wide text-muted",
					children: product.brand
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-1 text-4xl",
					children: product.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-2xl text-accent",
					children: euros(product.priceCents)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm text-muted",
					children: [
						product.viewCount,
						" vue",
						product.viewCount > 1 ? "s" : "",
						" · stock ",
						product.stock
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center gap-1 text-star",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-4 fill-current" }),
						product.reviewCount ? product.avgRating.toFixed(1) : "Pas encore d'avis",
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
					className: "mt-4 max-w-prose text-ink",
					children: product.description
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy,
							onClick: wish,
							className: `inline-flex min-h-11 items-center gap-2 rounded-md border px-4 ${product.wished ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: `size-4 ${product.wished ? "fill-current" : ""}` }), product.wished ? "Dans les favoris" : "Ajouter aux favoris"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: busy,
							onClick: () => cart(product.cartQty > 0 ? product.cartQty : 1),
							className: "inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-fg",
							children: product.cartQty > 0 ? `Dans le panier (${product.cartQty})` : "Ajouter au panier"
						}),
						product.cartQty > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: busy,
							onClick: () => cart(0),
							className: "min-h-11 rounded-md px-3 text-sm text-muted",
							children: "Retirer"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: review,
					className: "mt-8 space-y-3 rounded-lg border border-line bg-surface p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-xl",
							children: "Votre avis"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-1",
							children: [
								1,
								2,
								3,
								4,
								5
							].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setRating(n),
								className: `size-11 rounded-md ${n <= rating ? "text-star" : "text-line"}`,
								"aria-label": `${n} étoiles`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: `mx-auto size-5 ${n <= rating ? "fill-current" : ""}` })
							}, n))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							value: comment,
							onChange: (e) => setComment(e.target.value),
							rows: 3,
							placeholder: "Commentaire (facultatif)",
							className: "w-full rounded-md border border-line bg-bg px-3 py-2"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: busy,
							className: "min-h-11 rounded-md bg-ink px-4 text-primary-fg",
							children: "Publier l'avis"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-6 space-y-3",
					children: reviews.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-md border border-line bg-surface p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-medium",
								children: [
									r.displayName,
									" ",
									r.mine && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted",
										children: "(vous)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-2 text-star",
										children: "★".repeat(r.rating)
									})
								]
							}),
							r.comment && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm",
								children: r.comment
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-muted",
								children: r.createdAt
							})
						]
					}, r.id))
				})
			] })]
		})
	] });
}
//#endregion
export { ProductPage as component };
