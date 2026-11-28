import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { ShopShell } from "@/components/shop-shell";
import { createProduct, deleteProduct, getProfile, listProducts, type ProductCard } from "@/lib/shop.functions";

export const Route = createFileRoute("/admin")({ component: AdminPage });

const empty = {
  name: "",
  brand: "Oussai",
  category: "Sport" as const,
  priceEuros: 29,
  description: "",
  stock: 10,
  hue: "forest" as const,
};

function AdminPage() {
  const [form, setForm] = useState(empty);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [products, setProducts] = useState<ProductCard[] | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAdminData() {
      try {
        const profile = await getProfile();
        if (cancelled) return;
        const isAdmin = profile.role === "admin";
        setAllowed(isAdmin);
        if (!isAdmin) return;

        const catalogue = await listProducts();
        if (!cancelled) setProducts(catalogue);
      } catch {
        if (!cancelled) setAllowed(false);
      }
    }

    void loadAdminData();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await createProduct({ data: form });
      const catalogue = await listProducts();
      setProducts(catalogue);
      setForm(empty);
      setMessage("Produit publié dans le catalogue.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publication impossible.");
    }
  }

  async function onDelete(product: ProductCard) {
    if (!window.confirm(`Retirer « ${product.name} » du catalogue ?`)) return;

    setError("");
    setMessage("");
    setDeletingId(product.id);
    try {
      await deleteProduct({ data: { productId: product.id } });
      setProducts((current) => current?.filter((item) => item.id !== product.id) ?? null);
      setMessage(`« ${product.name} » a été retiré du catalogue.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <ShopShell title="Administration des produits">
      {allowed === null && <p className="text-muted">Vérification du compte…</p>}
      {allowed === false && (
        <p className="max-w-lg text-muted">
          Cet espace est réservé aux comptes administrateurs autorisés.
        </p>
      )}
      {allowed && (
        <div className="space-y-10">
          <section className="max-w-2xl rounded-xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="mb-5 text-2xl">Ajouter un produit</h2>
            <form onSubmit={onSubmit} className="grid gap-3">
              <Field label="Nom">
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
              </Field>
              <Field label="Marque">
                <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className={input} />
              </Field>
              <Field label="Catégorie">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })}
                  className={input}
                >
                  {["Sport", "Maison", "Électronique", "Mode"].map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Prix (€)">
                  <input
                    required
                    type="number"
                    min={1}
                    step="0.01"
                    value={form.priceEuros}
                    onChange={(e) => setForm({ ...form, priceEuros: Number(e.target.value) })}
                    className={input}
                  />
                </Field>
                <Field label="Stock">
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className={input}
                  />
                </Field>
              </div>
              <Field label="Couleur de la vignette">
                <select value={form.hue} onChange={(e) => setForm({ ...form, hue: e.target.value as typeof form.hue })} className={input}>
                  <option value="forest">Vert</option>
                  <option value="sand">Sable</option>
                  <option value="ink">Encre</option>
                  <option value="clay">Terre</option>
                </select>
              </Field>
              <Field label="Description">
                <textarea
                  required
                  minLength={8}
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={input}
                />
              </Field>
              <button type="submit" className="min-h-11 rounded-md bg-primary px-4 font-medium text-primary-fg">
                Publier dans la boutique
              </button>
            </form>
          </section>

          {error && <p className="text-sm text-danger">{error}</p>}
          {message && <p className="text-sm text-primary">{message}</p>}

          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">Catalogue</p>
                <h2 className="mt-1 text-2xl">Gérer les produits</h2>
              </div>
              <span className="rounded-full bg-surface px-3 py-1.5 text-sm text-muted">
                {products ? `${products.length} produits actifs` : "Chargement…"}
              </span>
            </div>

            {products && products.length === 0 && (
              <p className="rounded-lg border border-line bg-surface p-5 text-muted">
                Aucun produit actif dans le catalogue.
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(products ?? []).map((product) => (
                <article key={product.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                  <div className="h-40 overflow-hidden bg-sand">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.imageAlt ?? product.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-full place-items-center bg-primary text-4xl font-display text-primary-fg">
                        {product.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xs uppercase tracking-wide text-muted">{product.category} · {product.brand}</p>
                    <h3 className="mt-1 line-clamp-2 min-h-12 text-lg font-semibold">{product.name}</h3>
                    <p className="mt-2 text-sm text-muted">Stock : {product.stock}</p>
                    <button
                      type="button"
                      disabled={deletingId === product.id}
                      onClick={() => void onDelete(product)}
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-danger/25 px-3 text-sm font-medium text-danger transition-colors hover:bg-danger/5 disabled:cursor-wait disabled:opacity-60"
                    >
                      <Trash2 className="size-4" />
                      {deletingId === product.id ? "Suppression…" : "Supprimer le produit"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </ShopShell>
  );
}

const input = "mt-1 w-full rounded-md border border-line bg-bg px-3 py-2.5";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}
