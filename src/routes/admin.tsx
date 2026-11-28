import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { ShopShell } from "@/components/shop-shell";
import { euros } from "@/lib/money";
import {
  createProduct,
  deleteProduct,
  getProfile,
  listProducts,
  updateProduct,
  type ProductCard,
} from "@/lib/shop.functions";

export const Route = createFileRoute("/admin")({ component: AdminPage });

type Category = "Sport" | "Maison" | "Électronique" | "Mode";
type Hue = "forest" | "sand" | "ink" | "clay";
type ProductFormState = {
  name: string;
  brand: string;
  category: Category;
  priceEuros: number;
  description: string;
  stock: number;
  hue: Hue;
  // undefined = keep existing image when editing; "" = explicitly remove it.
  imageUrl?: string;
};
type AdminTab = "add" | "edit" | "search";

const emptyForm: ProductFormState = {
  name: "",
  brand: "Oussai",
  category: "Sport",
  priceEuros: 29,
  description: "",
  stock: 10,
  hue: "forest",
};

function toForm(product: ProductCard): ProductFormState {
  return {
    name: product.name,
    brand: product.brand,
    category: product.category as Category,
    priceEuros: product.priceCents / 100,
    description: product.description,
    stock: product.stock,
    hue: product.hue as Hue,
    imageUrl: product.imageUrl,
  };
}

function readImageFile(file: File): Promise<string> {
  const accepted = ["image/jpeg", "image/png", "image/webp"];
  if (!accepted.includes(file.type)) {
    return Promise.reject(new Error("Choisissez une image PNG, JPEG ou WebP."));
  }
  if (file.size > 500 * 1024) {
    return Promise.reject(new Error("L'image doit faire 500 Ko maximum."));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Lecture de l'image impossible."));
    };
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.readAsDataURL(file);
  });
}

function ProductFields({
  form,
  onChange,
  onImageFile,
  imageError,
  currentProduct,
}: {
  form: ProductFormState;
  onChange: <K extends keyof ProductFormState>(field: K, value: ProductFormState[K]) => void;
  onImageFile: (file?: File) => void;
  imageError: string;
  currentProduct?: ProductCard;
}) {
  const imageChosen = typeof form.imageUrl === "string" && form.imageUrl.length > 0;
  const imageRemoved = form.imageUrl === "";
  const hasCurrentImage = Boolean(
    currentProduct?.imageUrl || currentProduct?.hasUploadedImage,
  );

  return (
    <>
      <Field label="Nom du produit">
        <input required value={form.name} onChange={(e) => onChange("name", e.target.value)} className={input} maxLength={80} />
      </Field>
      <Field label="Marque">
        <input required value={form.brand} onChange={(e) => onChange("brand", e.target.value)} className={input} maxLength={40} />
      </Field>
      <Field label="Catégorie">
        <select value={form.category} onChange={(e) => onChange("category", e.target.value as Category)} className={input}>
          {["Sport", "Maison", "Électronique", "Mode"].map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prix (€)">
          <input
            required
            type="number"
            min={0.01}
            step="0.01"
            value={form.priceEuros}
            onChange={(e) => onChange("priceEuros", Number(e.target.value))}
            className={input}
          />
        </Field>
        <Field label="Stock">
          <input
            required
            type="number"
            min={0}
            max={999}
            value={form.stock}
            onChange={(e) => onChange("stock", Number(e.target.value))}
            className={input}
          />
        </Field>
      </div>
      <Field label="Couleur de la vignette">
        <select value={form.hue} onChange={(e) => onChange("hue", e.target.value as Hue)} className={input}>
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
          maxLength={500}
          rows={4}
          value={form.description}
          onChange={(e) => onChange("description", e.target.value)}
          className={input}
        />
      </Field>

      <section className="space-y-3 rounded-xl border border-line bg-bg p-4">
        <div>
          <h3 className="font-semibold">Image du produit</h3>
          <p className="mt-1 text-xs text-muted">
            Importez un fichier PNG, JPEG ou WebP (500 Ko maximum), ou collez une URL d'image.
          </p>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface px-3 text-sm font-medium hover:border-primary">
          <ImagePlus className="size-4" />
          Choisir une image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              onImageFile(file);
            }}
          />
        </label>
        <Field label="Ou URL de l'image">
          <input
            type="url"
            value={typeof form.imageUrl === "string" && !form.imageUrl.startsWith("data:image/") ? form.imageUrl : ""}
            onChange={(e) => onChange("imageUrl", e.target.value)}
            placeholder="https://exemple.com/image.jpg"
            className={input}
          />
        </Field>
        {imageError && <p className="text-sm text-danger">{imageError}</p>}
        {imageChosen ? (
          <img src={form.imageUrl} alt="Aperçu du produit" className="h-44 w-full rounded-lg object-cover" />
        ) : !imageRemoved && hasCurrentImage && currentProduct ? (
          <div className="overflow-hidden rounded-lg">
            <ProductImage
              imageUrl={currentProduct.imageUrl}
              imageAlt={currentProduct.imageAlt}
              productId={currentProduct.id}
              hasUploadedImage={currentProduct.hasUploadedImage}
              hue={currentProduct.hue}
              category={currentProduct.category}
              name={currentProduct.name}
            />
          </div>
        ) : (
          <p className="rounded-lg bg-surface px-3 py-5 text-center text-sm text-muted">
            Aucune image sélectionnée
          </p>
        )}
        {(imageChosen || hasCurrentImage) && !imageRemoved && (
          <button type="button" onClick={() => onChange("imageUrl", "")} className="text-sm font-medium text-danger hover:underline">
            Retirer l'image
          </button>
        )}
      </section>
    </>
  );
}

function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("add");
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [products, setProducts] = useState<ProductCard[] | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [formAdd, setFormAdd] = useState<ProductFormState>(emptyForm);
  const [formEdit, setFormEdit] = useState<ProductFormState>(emptyForm);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [addImageError, setAddImageError] = useState("");
  const [editImageError, setEditImageError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      try {
        const profile = await getProfile();
        if (cancelled) return;
        const isAdmin = profile.role === "admin";
        setAllowed(isAdmin);
        if (!isAdmin) return;

        try {
          const items = await listProducts();
          if (!cancelled) setProducts(items);
        } catch (err) {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : "Chargement du catalogue impossible.");
          }
        }
      } catch {
        if (!cancelled) setAllowed(false);
      }
    }
    void initialize();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedProduct = products?.find((product) => product.id === selectedProductId) ?? null;
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (products ?? []).filter((product) =>
      !query || `${product.name} ${product.brand} ${product.category}`.toLowerCase().includes(query),
    );
  }, [products, search]);

  async function refreshProducts() {
    setLoadingProducts(true);
    try {
      const items = await listProducts();
      setProducts(items);
      return items;
    } finally {
      setLoadingProducts(false);
    }
  }

  async function attachImage(
    file: File | undefined,
    setForm: React.Dispatch<React.SetStateAction<ProductFormState>>,
    setImageError: (message: string) => void,
  ) {
    if (!file) return;
    setImageError("");
    try {
      const imageUrl = await readImageFile(file);
      setForm((current) => ({ ...current, imageUrl }));
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Image invalide.");
    }
  }

  async function submitAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await createProduct({ data: formAdd });
      await refreshProducts();
      setFormAdd(emptyForm);
      setAddImageError("");
      setMessage("Produit ajouté et enregistré dans MongoDB.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ajout du produit impossible.");
    } finally {
      setSaving(false);
    }
  }

  function selectProduct(id: string) {
    setSelectedProductId(id);
    const product = products?.find((item) => item.id === id);
    if (product) {
      setFormEdit(toForm(product));
      setEditImageError("");
    } else {
      setFormEdit(emptyForm);
    }
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { imageUrl, ...fields } = formEdit;
      await updateProduct({
        data: {
          ...fields,
          ...(imageUrl === undefined ? {} : { imageUrl }),
          productId: selectedProduct.id,
        },
      });
      setMessage("Les modifications ont été enregistrées dans MongoDB.");

      try {
        const items = await refreshProducts();
        const savedProduct = items.find((product) => product.id === selectedProduct.id);
        if (savedProduct) setFormEdit(toForm(savedProduct));
      } catch {
        setError("Le produit a bien été enregistré, mais le catalogue n'a pas pu être actualisé. Cliquez sur « Recharger les produits ».");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err) || "Modification impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product: ProductCard) {
    if (!window.confirm(`Supprimer « ${product.name} » du catalogue ?`)) return;
    setDeletingId(product.id);
    setError("");
    setMessage("");
    try {
      await deleteProduct({ data: { productId: product.id } });
      setProducts((current) => current?.filter((item) => item.id !== product.id) ?? null);
      if (selectedProductId === product.id) {
        setSelectedProductId("");
        setFormEdit(emptyForm);
      }
      setMessage(`« ${product.name} » a été retiré du catalogue MongoDB.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setDeletingId(null);
    }
  }

  function updateFormField<K extends keyof ProductFormState>(
    setter: React.Dispatch<React.SetStateAction<ProductFormState>>,
    field: K,
    value: ProductFormState[K],
  ) {
    setter((current) => ({ ...current, [field]: value }));
  }

  const updateAddField = <K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K],
  ) => updateFormField(setFormAdd, field, value);

  const updateEditField = <K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K],
  ) => updateFormField(setFormEdit, field, value);

  return (
    <ShopShell title="Administration du catalogue">
      {allowed === null && <p className="text-muted">Vérification du compte administrateur…</p>}
      {allowed === false && (
        <p className="max-w-lg rounded-xl border border-line bg-surface p-5 text-muted">
          Cet espace est réservé aux comptes administrateurs autorisés.
        </p>
      )}

      {allowed && (
        <div className="space-y-5">
          <div role="tablist" aria-label="Gestion des produits" className="flex flex-wrap gap-2 border-b border-line pb-3">
            <TabButton active={activeTab === "add"} onClick={() => { setActiveTab("add"); setError(""); setMessage(""); }}>
              <Plus className="size-4" /> Ajouter un produit
            </TabButton>
            <TabButton active={activeTab === "edit"} onClick={() => { setActiveTab("edit"); setError(""); setMessage(""); }}>
              <Pencil className="size-4" /> Modifier un produit
            </TabButton>
            <TabButton active={activeTab === "search"} onClick={() => { setActiveTab("search"); setError(""); setMessage(""); }}>
              <Search className="size-4" /> Rechercher / supprimer
            </TabButton>
          </div>

          {error && <p role="alert" className="rounded-lg bg-danger/5 px-4 py-3 text-sm text-danger">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-primary/5 px-4 py-3 text-sm text-primary">{message}</p>}

          {activeTab === "add" && (
            <section className="max-w-2xl rounded-xl border border-line bg-surface p-5 sm:p-6">
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">Onglet 01</p>
                <h2 className="mt-1 text-2xl">Ajouter un produit</h2>
                <p className="mt-1 text-sm text-muted">Les caractéristiques et l'image seront enregistrées dans MongoDB.</p>
              </div>
              <form onSubmit={submitAdd} className="grid gap-4">
                <ProductFields
                  form={formAdd}
                  onChange={updateAddField}
                  onImageFile={(file) => void attachImage(file, setFormAdd, setAddImageError)}
                  imageError={addImageError}
                />
                <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-fg disabled:opacity-60">
                  <Plus className="size-4" />
                  {saving ? "Enregistrement…" : "Ajouter le produit"}
                </button>
              </form>
            </section>
          )}

          {activeTab === "edit" && (
            <section className="max-w-2xl rounded-xl border border-line bg-surface p-5 sm:p-6">
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">Onglet 02</p>
                <h2 className="mt-1 text-2xl">Modifier les caractéristiques</h2>
                <p className="mt-1 text-sm text-muted">Sélectionnez un produit, modifiez ses données puis enregistrez.</p>
              </div>
              <Field label="Produit à modifier">
                <select
                  value={selectedProductId}
                  onChange={(e) => selectProduct(e.target.value)}
                  disabled={!products?.length}
                  className={input}
                >
                  <option value="">Choisir un produit…</option>
                  {(products ?? []).map((product) => (
                    <option key={product.id} value={product.id}>{product.name} — {product.category}</option>
                  ))}
                </select>
              </Field>
              {!products && <p className="mt-4 text-sm text-muted">Chargement du catalogue…</p>}
              {products && products.length === 0 && <p className="mt-4 text-sm text-muted">Aucun produit actif.</p>}
              {selectedProduct && (
                <form noValidate onSubmit={submitEdit} className="mt-5 grid gap-4 border-t border-line pt-5">
                  <ProductFields
                    key={selectedProduct.id}
                    form={formEdit}
                    onChange={updateEditField}
                    onImageFile={(file) => void attachImage(file, setFormEdit, setEditImageError)}
                    imageError={editImageError}
                    currentProduct={selectedProduct}
                  />
                  <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-fg disabled:opacity-60">
                    <Save className="size-4" />
                    {saving ? "Enregistrement…" : "Enregistrer les modifications"}
                  </button>
                </form>
              )}
            </section>
          )}

          {activeTab === "search" && (
            <section className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">Onglet 03</p>
                <h2 className="mt-1 text-2xl">Rechercher et supprimer des produits</h2>
                <p className="mt-1 text-sm text-muted">La suppression retire le produit du catalogue sans effacer son historique.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher par nom, marque ou catégorie…"
                    className={`${input} pl-10`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void refreshProducts().catch((err) => setError(err instanceof Error ? err.message : "Chargement impossible."))}
                  disabled={loadingProducts}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-bg disabled:opacity-60"
                >
                  <RefreshCw className={`size-4 ${loadingProducts ? "animate-spin" : ""}`} />
                  Recharger les produits
                </button>
              </div>

              <div className="flex items-center justify-between text-sm text-muted">
                <span>{filteredProducts.length} résultat(s)</span>
                <span>{products?.length ?? 0} produit(s) actif(s)</span>
              </div>

              {filteredProducts.length === 0 ? (
                <p className="rounded-xl border border-line bg-surface p-6 text-center text-muted">
                  Aucun produit ne correspond à cette recherche.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <article key={product.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                      <ProductImage
                        imageUrl={product.imageUrl}
                        imageAlt={product.imageAlt}
                        productId={product.id}
                        hasUploadedImage={product.hasUploadedImage}
                        hue={product.hue}
                        category={product.category}
                        name={product.name}
                      />
                      <div className="p-4">
                        <p className="text-xs uppercase tracking-wide text-muted">{product.category} · {product.brand}</p>
                        <h3 className="mt-1 min-h-12 text-lg font-semibold">{product.name}</h3>
                        <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-accent">{euros(product.priceCents)}</span>
                          <span className="text-muted">Stock : {product.stock}</span>
                        </div>
                        <button
                          type="button"
                          disabled={deletingId === product.id}
                          onClick={() => void removeProduct(product)}
                          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-danger/25 px-3 text-sm font-medium text-danger transition-colors hover:bg-danger/5 disabled:cursor-wait disabled:opacity-60"
                        >
                          <Trash2 className="size-4" />
                          {deletingId === product.id ? "Suppression…" : "Supprimer le produit"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </ShopShell>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${active ? "bg-primary text-primary-fg" : "border border-line bg-surface text-muted hover:bg-bg hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

const input = "mt-1 w-full rounded-md border border-line bg-bg px-3 py-2.5";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      {children}
    </label>
  );
}
