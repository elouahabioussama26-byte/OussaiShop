import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/product-image";
import { ShopShell } from "@/components/shop-shell";
import { euros } from "@/lib/money";
import {
  getProduct,
  deleteOwnReview,
  saveReview,
  setCartQty,
  toggleWishlist,
  type ProductCard,
  type ReviewRow,
} from "@/lib/shop.functions";

export const Route = createFileRoute("/product/$id")({ component: ProductPage });

function ProductPage() {
  const { id } = Route.useParams();
  const [product, setProduct] = useState<ProductCard | null>(null);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(trackView = true) {
    const data = await getProduct({ data: { productId: id, trackView } });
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

  useEffect(() => {
    load().catch(() => setError("Impossible d'ouvrir ce produit."));
  }, [id]);

  async function wish() {
    if (!product) return;
    setBusy(true);
    const res = await toggleWishlist({ data: { productId: product.id } });
    setProduct({ ...product, wished: res.wished });
    setBusy(false);
  }

  async function cart(qty: number) {
    if (!product) return;
    setBusy(true);
    const res = await setCartQty({ data: { productId: product.id, qty } });
    setProduct({ ...product, cartQty: res.qty });
    setBusy(false);
  }

  async function review(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setBusy(true);
    setError("");
    try {
      await saveReview({ data: { productId: product.id, rating, comment } });
      await load(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publication de l'avis impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function removeOwnReview() {
    if (!product) return;
    if (!window.confirm("Supprimer votre avis pour ce produit ?")) return;

    setBusy(true);
    setError("");
    try {
      await deleteOwnReview({ data: { productId: product.id } });
      setRating(5);
      setComment("");
      await load(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression de l'avis impossible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ShopShell>
      <Link to="/shop" className="text-sm text-primary">
        Retour aux produits
      </Link>
      {error && <p className="mt-4 text-danger">{error}</p>}
      {!product && !error && <p className="mt-6 text-muted">Chargement…</p>}
      {product && (
        <div className="mt-4 grid gap-8 lg:grid-cols-2">
          <ProductImage imageUrl={product.imageUrl} imageAlt={product.imageAlt} productId={product.id} hasUploadedImage={product.hasUploadedImage} hue={product.hue} category={product.category} name={product.name} large />
          <div>
            <p className="text-sm uppercase tracking-wide text-muted">{product.brand}</p>
            <h1 className="mt-1 text-4xl">{product.name}</h1>
            <p className="mt-3 text-2xl text-accent">{euros(product.priceCents)}</p>
            <p className="mt-2 text-sm text-muted">
              {product.viewCount} vue{product.viewCount > 1 ? "s" : ""} · stock {product.stock}
            </p>
            <div className="mt-2 flex items-center gap-1 text-star">
              <Star className="size-4 fill-current" />
              {product.reviewCount ? product.avgRating.toFixed(1) : "Pas encore d'avis"}
              <span className="text-muted">({product.reviewCount})</span>
            </div>
            <p className="mt-4 max-w-prose text-ink">{product.description}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={wish}
                className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 ${
                  product.wished ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface"
                }`}
              >
                <Heart className={`size-4 ${product.wished ? "fill-current" : ""}`} />
                {product.wished ? "Dans les favoris" : "Ajouter aux favoris"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => cart(product.cartQty > 0 ? product.cartQty : 1)}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-fg"
              >
                {product.cartQty > 0 ? `Dans le panier (${product.cartQty})` : "Ajouter au panier"}
              </button>
              {product.cartQty > 0 && (
                <button type="button" disabled={busy} onClick={() => cart(0)} className="min-h-11 rounded-md px-3 text-sm text-muted">
                  Retirer
                </button>
              )}
            </div>

            <form onSubmit={review} className="mt-8 space-y-3 rounded-lg border border-line bg-surface p-4">
              <h2 className="text-xl">Votre avis</h2>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`size-11 rounded-md ${n <= rating ? "text-star" : "text-line"}`}
                    aria-label={`${n} étoiles`}
                  >
                    <Star className={`mx-auto size-5 ${n <= rating ? "fill-current" : ""}`} />
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder="Commentaire (facultatif)"
                className="w-full rounded-md border border-line bg-bg px-3 py-2"
              />
              <button type="submit" disabled={busy} className="min-h-11 rounded-md bg-ink px-4 text-primary-fg">
                Publier l'avis
              </button>
            </form>

            <ul className="mt-6 space-y-3">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-md border border-line bg-surface p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">
                        {r.displayName} {r.mine && <span className="text-muted">(vous)</span>}
                        <span className="ml-2 text-star">{"★".repeat(r.rating)}</span>
                      </p>
                      <p className="mt-1 text-xs text-muted">{r.createdAt}</p>
                    </div>
                    {r.mine && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void removeOwnReview()}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-danger transition-colors hover:bg-danger/5 disabled:cursor-wait disabled:opacity-60"
                        aria-label="Supprimer votre avis"
                      >
                        <Trash2 className="size-3.5" />
                        Supprimer mon avis
                      </button>
                    )}
                  </div>
                  {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </ShopShell>
  );
}
