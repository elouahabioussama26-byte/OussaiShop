import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ProductTile } from "@/components/product-card";
import { ShopShell } from "@/components/shop-shell";
import { listProducts, setCartQty, toggleWishlist, type ProductCard } from "@/lib/shop.functions";

export const Route = createFileRoute("/shop")({ component: ShopPage });

function ShopPage() {
  const [items, setItems] = useState<ProductCard[] | null>(null);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("Tous");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listProducts()
      .then(setItems)
      .catch(() => setError("Impossible de charger les produits."));
  }, []);

  const categories = useMemo(() => {
    const set = new Set((items ?? []).map((p) => p.category));
    return ["Tous", ...set];
  }, [items]);

  const visible = (items ?? []).filter((p) => {
    const okCat = category === "Tous" || p.category === category;
    const okQ = !q || `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase());
    return okCat && okQ;
  });

  async function onWish(id: string) {
    setBusy(true);
    try {
      const res = await toggleWishlist({ data: { productId: id } });
      setItems((prev) => prev?.map((p) => (p.id === id ? { ...p, wished: res.wished } : p)) ?? null);
    } finally {
      setBusy(false);
    }
  }

  async function onCart(id: string, qty: number) {
    setBusy(true);
    try {
      const res = await setCartQty({ data: { productId: id, qty } });
      setItems((prev) => prev?.map((p) => (p.id === id ? { ...p, cartQty: res.qty } : p)) ?? null);
    } finally {
      setBusy(false);
    }
  }

  // Keep the incoming order untouched: a ranking returned by the recommendation
  // layer will automatically occupy the larger visual positions.
  const useEditorialLayout = visible.length >= 3;

  return (
    <ShopShell title="Produits">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher"
          className="min-h-11 flex-1 rounded-md border border-line bg-surface px-3"
        />
        <div className="flex gap-2 overflow-x-auto">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${
                category === c ? "bg-primary text-primary-fg" : "border border-line bg-surface"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="text-danger">{error}</p>}
      {!items && !error && <p className="text-muted">Chargement du catalogue…</p>}
      {items && visible.length === 0 && <p className="text-muted">Aucun produit pour cette recherche.</p>}
      <div className="shop-product-grid">
        {visible.map((product, index) => (
          <ProductTile
            key={product.id}
            product={product}
            visualRank={
              useEditorialLayout && index < 3 ? (index as 0 | 1 | 2) : null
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
