import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ProductTile } from "@/components/product-card";
import { ShopShell } from "@/components/shop-shell";
import {
  getRecommendedProducts,
  listProducts,
  setCartQty,
  toggleWishlist,
  type ProductCard,
} from "@/lib/shop.functions";

export const Route = createFileRoute("/shop")({ component: ShopPage });

function ShopPage() {
  const [items, setItems] = useState<ProductCard[] | null>(null);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("Tous");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<"catalog" | "recommended">("catalog");
  const [recommendedItems, setRecommendedItems] = useState<ProductCard[] | null>(null);
  const [recommendationSource, setRecommendationSource] = useState<"als" | "popular" | null>(null);
  const [recommendationRunDate, setRecommendationRunDate] = useState<string | null>(null);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [recommendationError, setRecommendationError] = useState("");

  useEffect(() => {
    listProducts()
      .then(setItems)
      .catch(() => setError("Impossible de charger les produits."));
  }, []);

  const categories = useMemo(() => {
    const set = new Set((items ?? []).map((p) => p.category));
    return ["Tous", ...set];
  }, [items]);

  const sourceItems =
    activeTab === "recommended" ? (recommendedItems ?? []) : (items ?? []);

  const visible = sourceItems.filter((p) => {
    const okCat =
      activeTab === "recommended" || category === "Tous" || p.category === category;
    const okQ = !q || `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase());
    return okCat && okQ;
  });

  async function showRecommendations() {
    setActiveTab("recommended");
    setCategory("Tous");
    if (recommendedItems !== null || recommendationLoading) return;

    setRecommendationLoading(true);
    setRecommendationError("");
    try {
      const result = await getRecommendedProducts();
      setRecommendedItems(result.products);
      setRecommendationSource(result.source);
      setRecommendationRunDate(result.runDate);
    } catch {
      setRecommendationError("Impossible de charger vos recommandations.");
    } finally {
      setRecommendationLoading(false);
    }
  }

  async function onWish(id: string) {
    setBusy(true);
    try {
      const res = await toggleWishlist({ data: { productId: id } });
      setItems((prev) => prev?.map((p) => (p.id === id ? { ...p, wished: res.wished } : p)) ?? null);
      setRecommendedItems((prev) =>
        prev?.map((p) => (p.id === id ? { ...p, wished: res.wished } : p)) ?? null,
      );
    } finally {
      setBusy(false);
    }
  }

  async function onCart(id: string, qty: number) {
    setBusy(true);
    try {
      const res = await setCartQty({ data: { productId: id, qty } });
      setItems((prev) => prev?.map((p) => (p.id === id ? { ...p, cartQty: res.qty } : p)) ?? null);
      setRecommendedItems((prev) =>
        prev?.map((p) => (p.id === id ? { ...p, cartQty: res.qty } : p)) ?? null,
      );
    } finally {
      setBusy(false);
    }
  }

  // Keep the incoming order untouched: a ranking returned by the recommendation
  // layer will automatically occupy the larger visual positions.
  const useEditorialLayout = visible.length >= 3;

  return (
    <ShopShell title="Produits">
      <div className="mb-5 space-y-4">
        <div
          className="flex flex-wrap gap-2 rounded-xl border border-line bg-surface p-1"
          role="tablist"
          aria-label="Navigation des produits"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "catalog"}
            onClick={() => setActiveTab("catalog")}
            className={`min-h-11 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeTab === "catalog"
                ? "bg-primary text-primary-fg shadow-sm"
                : "text-muted hover:bg-bg hover:text-ink"
            }`}
          >
            Tous les produits
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recommended"}
            onClick={() => void showRecommendations()}
            className={`min-h-11 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeTab === "recommended"
                ? "bg-primary text-primary-fg shadow-sm"
                : "text-muted hover:bg-bg hover:text-ink"
            }`}
          >
            Produits recommandés
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher"
            className="min-h-11 flex-1 rounded-md border border-line bg-surface px-3"
          />
          {activeTab === "catalog" && (
            <div className="flex gap-2 overflow-x-auto">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${
                    category === c
                      ? "bg-primary text-primary-fg"
                      : "border border-line bg-surface"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <p className="mb-3 text-danger">{error}</p>}

      {activeTab === "catalog" && !items && !error && (
        <p className="text-muted">Chargement du catalogue…</p>
      )}

      {activeTab === "catalog" && items && visible.length === 0 && (
        <p className="text-muted">Aucun produit pour cette recherche.</p>
      )}

      {activeTab === "recommended" && recommendationLoading && (
        <p className="text-muted">Préparation de vos recommandations…</p>
      )}

      {activeTab === "recommended" && recommendationError && (
        <p className="text-danger">{recommendationError}</p>
      )}

      {activeTab === "recommended" &&
        !recommendationLoading &&
        !recommendationError &&
        recommendationSource === "als" && (
          <p className="mb-4 text-sm text-muted">
            Sélection personnalisée par notre moteur de recommandation
            {recommendationRunDate ? ` · Modèle du ${recommendationRunDate}` : ""}.
          </p>
        )}

      {activeTab === "recommended" &&
        !recommendationLoading &&
        !recommendationError &&
        recommendationSource === "popular" && (
          <p className="mb-4 text-sm text-muted">
            Suggestions populaires en attendant davantage d'interactions pour
            affiner les recommandations personnalisées.
          </p>
        )}

      {activeTab === "recommended" &&
        !recommendationLoading &&
        !recommendationError &&
        recommendedItems !== null &&
        visible.length === 0 && (
          <p className="text-muted">
            Aucune recommandation disponible pour le moment. Consultez quelques
            produits pour personnaliser votre sélection.
          </p>
        )}

      <div className="shop-product-grid">
        {visible.map((product, index) => (
          <ProductTile
            key={product.id}
            product={product}
            visualRank={
              visible.length >= 3 && index < 3 ? (index as 0 | 1 | 2) : null
            }
            busy={busy}
            onWish={onWish}
            onCart={onCart}
          />
        ))}
      </div>
    </ShopShell>
  );
}
