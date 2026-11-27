import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShopShell } from "@/components/shop-shell";
import { euros } from "@/lib/money";
import { listMine, setCartQty, type ProductCard } from "@/lib/shop.functions";

export const Route = createFileRoute("/cart")({ component: CartPage });

function CartPage() {
  const [items, setItems] = useState<ProductCard[] | null>(null);

  function reload() {
    listMine().then((data) => setItems(data.cart));
  }
  useEffect(() => {
    reload();
  }, []);

  async function change(id: number, qty: number) {
    await setCartQty({ data: { productId: id, qty } });
    reload();
  }

  const total = (items ?? []).reduce((sum, p) => sum + p.priceCents * p.cartQty, 0);

  return (
    <ShopShell title="Panier">
      {!items && <p className="text-muted">Chargement…</p>}
      {items && items.length === 0 && (
        <p className="text-muted">
          Le panier est vide. <Link to="/shop" className="text-primary underline">Voir les produits</Link>
        </p>
      )}
      <ul className="space-y-3">
        {(items ?? []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4">
            <div className="min-w-0 flex-1">
              <Link to="/product/$id" params={{ id: String(p.id) }} className="font-medium hover:text-primary">
                {p.name}
              </Link>
              <p className="text-sm text-muted">{euros(p.priceCents)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="size-11 rounded-md border border-line" onClick={() => change(p.id, p.cartQty - 1)}>
                −
              </button>
              <span className="w-6 text-center">{p.cartQty}</span>
              <button type="button" className="size-11 rounded-md border border-line" onClick={() => change(p.id, p.cartQty + 1)}>
                +
              </button>
            </div>
            <p className="w-24 text-right font-medium">{euros(p.priceCents * p.cartQty)}</p>
          </li>
        ))}
      </ul>
      {items && items.length > 0 && (
        <p className="mt-6 text-right text-xl">
          Total <span className="text-accent">{euros(total)}</span>
        </p>
      )}
    </ShopShell>
  );
}
