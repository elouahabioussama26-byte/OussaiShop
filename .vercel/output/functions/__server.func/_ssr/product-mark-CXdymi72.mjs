import { C as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/product-mark-CXdymi72.js
var import_jsx_runtime = require_jsx_runtime();
var hues = {
	forest: {
		bg: "bg-primary",
		fg: "text-primary-fg",
		band: "bg-primary-fg/15"
	},
	sand: {
		bg: "bg-sand",
		fg: "text-ink",
		band: "bg-ink/8"
	},
	ink: {
		bg: "bg-ink",
		fg: "text-primary-fg",
		band: "bg-primary-fg/12"
	},
	clay: {
		bg: "bg-accent",
		fg: "text-primary-fg",
		band: "bg-primary-fg/15"
	}
};
function ProductMark({ hue, category, name, large = false }) {
	const tone = hues[hue] ?? hues.forest;
	const initial = name.slice(0, 1).toUpperCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative flex ${large ? "h-72" : "h-44"} w-full items-end overflow-hidden ${tone.bg} ${tone.fg}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `absolute -right-6 -top-8 h-28 w-28 rounded-full ${tone.band}` }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `absolute left-6 top-6 h-16 w-16 rounded-full border border-current opacity-30` }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative flex w-full items-end justify-between px-4 pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `${large ? "text-6xl" : "text-4xl"} font-display leading-none`,
					children: initial
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink",
					children: category
				})]
			})
		]
	});
}
//#endregion
export { ProductMark as t };
