import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ProductTile } from "@/components/product-card";
import { ShopShell } from "@/components/shop-shell";
import { listMine, setCartQty, toggleWishlist, type ProductCard } from "@/lib/shop.functions";

export const Route = createFileRoute("/wishlist")({ component: WishlistPage });

function WishlistPage() {
  const [items, setItems] = useState<ProductCard[] | null>(null);

  function reload() {
    listMine().then((data) => setItems(data.wishlist));
  }

  useEffect(() => {
    reload();
  }, []);

  async function onWish(id: number) {
    await toggleWishlist({ data: { productId: id } });
    setItems((prev) => prev?.filter((p) => p.id !== id) ?? null);
  }

  async function onCart(id: number, qty: number) {
    const res = await setCartQty({ data: { productId: id, qty } });
    setItems((prev) => prev?.map((p) => (p.id === id ? { ...p, cartQty: res.qty } : p)) ?? null);
  }

  return (
    <ShopShell title="Favoris">
      {!items && <p className="text-muted">Chargement…</p>}
      {items && items.length === 0 && <p className="text-muted">Aucun favori pour le moment.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(items ?? []).map((product) => (
          <ProductTile key={product.id} product={product} onWish={onWish} onCart={onCart} />
        ))}
      </div>
    </ShopShell>
  );
}
