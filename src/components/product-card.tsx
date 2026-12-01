import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { euros } from "@/lib/money";
import type { ProductCard } from "@/lib/shop.functions";

export function ProductTile({
  product,
  visualRank = null,
  busy,
  onWish,
  onCart,
}: {
  product: ProductCard;
  visualRank?: 0 | 1 | 2 | null;
  busy?: boolean;
  onWish: (id: string) => void;
  onCart: (id: string, qty: number) => void;
}) {
  const visualClass =
    visualRank === 0
      ? "shop-product-card--lead"
      : visualRank === 1 || visualRank === 2
        ? "shop-product-card--support"
        : "";

  return (
    <article className={`shop-product-card ${visualClass} flex flex-col overflow-hidden border border-line bg-surface`}>
      <Link
        to="/product/$id"
        params={{ id: String(product.id) }}
        className="shop-product-image-link block"
      >
        <ProductImage
          imageUrl={product.imageUrl}
          imageAlt={product.imageAlt}
          productId={product.id}
          hasUploadedImage={product.hasUploadedImage}
          hue={product.hue}
          category={product.category}
          name={product.name}
          large={visualRank === 0}
        />
      </Link>
      <div className="shop-product-details flex flex-1 flex-col gap-2 p-3">
        <p className="text-xs uppercase tracking-wide text-muted">{product.brand}</p>
        <Link
          to="/product/$id"
          params={{ id: String(product.id) }}
          className="shop-product-name font-medium leading-snug hover:text-primary"
        >
          {product.name}
        </Link>
        <div className="flex items-center gap-1 text-sm text-star">
          <Star className="size-3.5 fill-current" />
          <span>{product.reviewCount ? product.avgRating.toFixed(1) : "—"}</span>
          <span className="text-muted">({product.reviewCount})</span>
        </div>
        <p className="mt-auto text-lg font-semibold text-accent">{euros(product.priceCents)}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onWish(product.id)}
            className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-md border px-2 text-sm ${
              product.wished ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface hover:bg-bg"
            }`}
          >
            <Heart className={`size-4 ${product.wished ? "fill-current" : ""}`} />
            Favori
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onCart(product.id, product.cartQty > 0 ? 0 : 1)}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-md bg-primary px-2 text-sm text-primary-fg hover:opacity-90"
          >
            <ShoppingBag className="size-4" />
            {product.cartQty > 0 ? "Retirer" : "Panier"}
          </button>
        </div>
      </div>
    </article>
  );
}
