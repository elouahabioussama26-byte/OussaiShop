import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react, x as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as getProfile, t as createProduct } from "./shop.functions-DEKxi7iw.mjs";
import { t as ShopShell } from "./shop-shell-CQMOUIxl.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-cYUxkQx6.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var empty = {
	name: "",
	brand: "Oussai",
	category: "Sport",
	priceEuros: 29,
	description: "",
	stock: 10,
	hue: "forest"
};
function AdminPage() {
	const navigate = useNavigate();
	const [form, setForm] = (0, import_react.useState)(empty);
	const [allowed, setAllowed] = (0, import_react.useState)(null);
	const [message, setMessage] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		getProfile().then((p) => {
			if (!p) return;
			if (p.role !== "admin") {
				setAllowed(false);
				return;
			}
			setAllowed(true);
		});
	}, []);
	async function onSubmit(e) {
		e.preventDefault();
		setError("");
		setMessage("");
		try {
			const res = await createProduct({ data: form });
			setMessage("Produit publié.");
			setForm(empty);
			await navigate({
				to: "/product/$id",
				params: { id: String(res.id) }
			});
		} catch (err) {
			setError(err instanceof Error ? err.message : "Publication impossible.");
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ShopShell, {
		title: "Publier un produit",
		children: [
			allowed === null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted",
				children: "Vérification du compte…"
			}),
			allowed === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-lg text-muted",
				children: "Cet espace est réservé à l'administrateur. Inscrivez-vous avec le code OUSSAI-ADMIN pour publier des produits."
			}),
			allowed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit,
				className: "grid max-w-xl gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Nom",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							required: true,
							value: form.name,
							onChange: (e) => setForm({
								...form,
								name: e.target.value
							}),
							className: input
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Marque",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							required: true,
							value: form.brand,
							onChange: (e) => setForm({
								...form,
								brand: e.target.value
							}),
							className: input
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Catégorie",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: form.category,
							onChange: (e) => setForm({
								...form,
								category: e.target.value
							}),
							className: input,
							children: [
								"Sport",
								"Maison",
								"Électronique",
								"Mode"
							].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: c }, c))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Prix (€)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "number",
								min: 1,
								step: "0.01",
								value: form.priceEuros,
								onChange: (e) => setForm({
									...form,
									priceEuros: Number(e.target.value)
								}),
								className: input
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Stock",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "number",
								min: 0,
								value: form.stock,
								onChange: (e) => setForm({
									...form,
									stock: Number(e.target.value)
								}),
								className: input
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Couleur de la vignette",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: form.hue,
							onChange: (e) => setForm({
								...form,
								hue: e.target.value
							}),
							className: input,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "forest",
									children: "Vert"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "sand",
									children: "Sable"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ink",
									children: "Encre"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "clay",
									children: "Terre"
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Description",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							required: true,
							minLength: 8,
							rows: 4,
							value: form.description,
							onChange: (e) => setForm({
								...form,
								description: e.target.value
							}),
							className: input
						})
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-danger",
						children: error
					}),
					message && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-primary",
						children: message
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "min-h-11 rounded-md bg-primary text-primary-fg",
						children: "Publier dans la boutique"
					})
				]
			})
		]
	});
}
var input = "mt-1 w-full rounded-md border border-line bg-surface px-3 py-2.5";
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block text-sm",
		children: [label, children]
	});
}
//#endregion
export { AdminPage as component };
