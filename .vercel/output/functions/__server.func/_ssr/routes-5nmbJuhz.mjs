import { C as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as useCurrentUserState, n as SignedIn, r as SignedOut } from "./gates-Cvbq5mIb.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-5nmbJuhz.js
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	const { isPending } = useCurrentUserState();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-screen bg-bg text-ink",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "mx-auto flex max-w-6xl items-center justify-between px-4 py-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-display text-2xl text-primary",
				children: "OussaiShop"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex gap-2 text-sm",
				children: isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-10 w-24 animate-pulse rounded-md bg-line" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SignedOut, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/login",
					className: "inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface",
					children: "Connexion"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/register",
					className: "inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-fg",
					children: "Créer un compte"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignedIn, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/shop",
					className: "inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-fg",
					children: "Entrer dans la boutique"
				}) })] })
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2 md:items-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium uppercase tracking-widest text-primary",
					children: "Marketplace"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-3 text-4xl leading-tight md:text-5xl",
					children: "Le quotidien, choisi simplement."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-md text-lg text-muted",
					children: "Sport, maison, mode et électronique. Consultez un produit, gardez-le en favori, ajoutez-le au panier et laissez un avis."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignedOut, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/register",
					className: "mt-8 inline-flex min-h-11 items-center rounded-md bg-accent px-5 text-primary-fg",
					children: "Commencer"
				}) })
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-3",
				children: [
					["Sport", "bg-primary text-primary-fg"],
					["Maison", "bg-sand text-ink"],
					["Mode", "bg-ink text-primary-fg"],
					["Tech", "bg-accent text-primary-fg"]
				].map(([label, cls]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `flex h-36 items-end rounded-lg p-4 font-display text-2xl ${cls}`,
					children: label
				}, label))
			})]
		})]
	});
}
//#endregion
export { Home as component };
