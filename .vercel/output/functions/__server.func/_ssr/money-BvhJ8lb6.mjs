//#region node_modules/.nitro/vite/services/ssr/assets/money-BvhJ8lb6.js
function euros(cents) {
	return new Intl.NumberFormat("fr-FR", {
		style: "currency",
		currency: "EUR"
	}).format(cents / 100);
}
//#endregion
export { euros as t };
