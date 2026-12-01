import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Ban,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Users,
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
import {
  deleteManagedUser,
  listManagedUsers,
  setManagedUserBlocked,
  updateManagedUser,
  type ManagedUser,
} from "@/lib/admin-users.functions";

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
type AdminTab = "add" | "edit" | "search" | "users";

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
  const navigate = useNavigate();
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
  const [managedUsers, setManagedUsers] = useState<ManagedUser[] | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [userActionId, setUserActionId] = useState<string | null>(null);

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
  const editingUser = managedUsers?.find((user) => user.id === editingUserId) ?? null;
  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    return (managedUsers ?? []).filter((user) =>
      !query || `${user.displayName} ${user.email}`.toLowerCase().includes(query),
    );
  }, [managedUsers, userSearch]);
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

  async function refreshUsers() {
    setLoadingUsers(true);
    try {
      const items = await listManagedUsers();
      setManagedUsers(items);
      return items;
    } finally {
      setLoadingUsers(false);
    }
  }

  function beginEditUser(user: ManagedUser) {
    setEditingUserId(user.id);
    setEditUserName(user.displayName);
    setEditUserEmail(user.email);
    setError("");
    setMessage("");
  }

  async function saveManagedUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser || editingUser.role === "admin") return;
    setUserActionId(editingUser.id);
    setError("");
    setMessage("");
    try {
      await updateManagedUser({
        data: {
          userId: editingUser.id,
          displayName: editUserName,
          email: editUserEmail,
        },
      });
      await refreshUsers();
      setEditingUserId(null);
      setMessage("Les informations de l'utilisateur ont été mises à jour dans MongoDB.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Modification de l'utilisateur impossible.");
    } finally {
      setUserActionId(null);
    }
  }

  async function toggleManagedUserBlocked(user: ManagedUser) {
    if (user.role === "admin") return;
    const nextBlocked = !user.blocked;
    const action = nextBlocked ? "bloquer" : "débloquer";
    if (!window.confirm(`Voulez-vous vraiment ${action} le compte de ${user.displayName} ?`)) return;
    setUserActionId(user.id);
    setError("");
    setMessage("");
    try {
      await setManagedUserBlocked({ data: { userId: user.id, blocked: nextBlocked } });
      await refreshUsers();
      if (editingUserId === user.id) setEditingUserId(null);
      setMessage(nextBlocked
        ? "Utilisateur bloqué. Ses sessions actives ont été révoquées."
        : "Utilisateur débloqué. Il devra se reconnecter.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Modification du statut impossible.");
    } finally {
      setUserActionId(null);
    }
  }

  async function removeManagedUser(user: ManagedUser) {
    if (user.role === "admin") return;
    if (!window.confirm(
      `Supprimer définitivement le compte de ${user.displayName} ( ${user.email} ) ? Ses sessions, son profil, son panier et sa liste de souhaits seront supprimés. Ses avis seront archivés.`,
    )) return;
    setUserActionId(user.id);
    setError("");
    setMessage("");
    try {
      await deleteManagedUser({ data: { userId: user.id } });
      await refreshUsers();
      if (editingUserId === user.id) setEditingUserId(null);
      setMessage("Le compte utilisateur a été supprimé de MongoDB.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression de l'utilisateur impossible.");
    } finally {
      setUserActionId(null);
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
      await navigate({ to: "/shop" });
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
      await navigate({ to: "/shop" });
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
      await navigate({ to: "/shop" });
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
          <div role="tablist" aria-label="Gestion du catalogue et des utilisateurs" className="flex flex-wrap gap-2 border-b border-line pb-3">
            <TabButton active={activeTab === "add"} onClick={() => { setActiveTab("add"); setError(""); setMessage(""); }}>
              <Plus className="size-4" /> Ajouter un produit
            </TabButton>
            <TabButton active={activeTab === "edit"} onClick={() => { setActiveTab("edit"); setError(""); setMessage(""); }}>
              <Pencil className="size-4" /> Modifier un produit
            </TabButton>
            <TabButton active={activeTab === "search"} onClick={() => { setActiveTab("search"); setError(""); setMessage(""); }}>
              <Search className="size-4" /> Rechercher / supprimer
            </TabButton>
            <TabButton
              active={activeTab === "users"}
              onClick={() => {
                setActiveTab("users");
                setError("");
                setMessage("");
                if (managedUsers === null) {
                  void refreshUsers().catch((err) =>
                    setError(err instanceof Error ? err.message : "Chargement des utilisateurs impossible."),
                  );
                }
              }}
            >
              <Users className="size-4" /> Gestion des utilisateurs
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

          {activeTab === "users" && (
            <section className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">Onglet 04</p>
                  <h2 className="mt-1 text-2xl">Gestion des utilisateurs</h2>
                  <p className="mt-1 text-sm text-muted">
                    Modifiez les informations, bloquez l'accès ou supprimez un compte. Les données sont synchronisées avec MongoDB.
                  </p>
                </div>
                <span className="rounded-full bg-bg px-3 py-1.5 text-sm text-muted">
                  {managedUsers?.length ?? 0} compte(s)
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Rechercher par nom ou adresse e-mail…"
                    className={`${input} pl-10`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void refreshUsers().catch((err) => setError(err instanceof Error ? err.message : "Chargement impossible."))}
                  disabled={loadingUsers}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-bg disabled:opacity-60"
                >
                  <RefreshCw className={`size-4 ${loadingUsers ? "animate-spin" : ""}`} />
                  Actualiser
                </button>
              </div>

              {editingUser && editingUser.role !== "admin" && (
                <form onSubmit={saveManagedUser} className="grid gap-4 rounded-xl border border-primary/25 bg-surface p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <div className="sm:col-span-3">
                    <h3 className="text-lg font-semibold">Modifier le compte</h3>
                    <p className="text-sm text-muted">{editingUser.email}</p>
                  </div>
                  <Field label="Nom affiché">
                    <input
                      required
                      minLength={2}
                      maxLength={80}
                      value={editUserName}
                      onChange={(e) => setEditUserName(e.target.value)}
                      className={input}
                    />
                  </Field>
                  <Field label="Adresse e-mail">
                    <input
                      required
                      type="email"
                      maxLength={254}
                      value={editUserEmail}
                      onChange={(e) => setEditUserEmail(e.target.value)}
                      className={input}
                    />
                  </Field>
                  <div className="flex gap-2 sm:pb-0.5">
                    <button
                      type="submit"
                      disabled={userActionId === editingUser.id}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-fg disabled:opacity-60"
                    >
                      <Save className="size-4" />
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingUserId(null)}
                      className="min-h-11 rounded-lg border border-line px-3 text-sm font-medium hover:bg-bg"
                    >
                      Annuler
                    </button>
                  </div>
                  <p className="text-xs text-muted sm:col-span-3">
                    En cas de changement d'e-mail, l'adresse devra être vérifiée à nouveau.
                  </p>
                </form>
              )}

              {loadingUsers && managedUsers === null ? (
                <p className="rounded-xl border border-line bg-surface p-6 text-center text-muted">Chargement des utilisateurs…</p>
              ) : filteredUsers.length === 0 ? (
                <p className="rounded-xl border border-line bg-surface p-6 text-center text-muted">
                  {managedUsers?.length ? "Aucun utilisateur ne correspond à cette recherche." : "Aucun compte utilisateur trouvé."}
                </p>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {filteredUsers.map((user) => {
                    const protectedAdmin = user.role === "admin";
                    const busy = userActionId === user.id;
                    return (
                      <article key={user.id} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="break-words text-lg font-semibold">{user.displayName}</h3>
                            <p className="break-all text-sm text-muted">{user.email}</p>
                            <p className="mt-2 text-xs text-muted">
                              Inscription : {user.createdAt ? new Date(user.createdAt).toLocaleDateString("fr-FR") : "Non renseignée"}
                              {" · "}
                              {user.emailVerified ? "E-mail vérifié" : "E-mail non vérifié"}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className="rounded-full bg-bg px-2.5 py-1 text-xs font-semibold">
                              {protectedAdmin ? "Administrateur" : "Client"}
                            </span>
                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.blocked ? "bg-danger/10 text-danger" : "bg-primary/10 text-primary"}`}>
                              {user.blocked ? "Bloqué" : "Actif"}
                            </span>
                          </div>
                        </div>

                        {protectedAdmin ? (
                          <p className="mt-4 flex items-center gap-2 rounded-lg bg-bg px-3 py-2 text-xs text-muted">
                            <ShieldCheck className="size-4 shrink-0 text-primary" />
                            Compte administrateur principal protégé.
                          </p>
                        ) : (
                          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => beginEditUser(user)}
                              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Pencil className="size-4" /> Modifier
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void toggleManagedUserBlocked(user)}
                              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:bg-bg disabled:opacity-50"
                            >
                              <Ban className="size-4" /> {user.blocked ? "Débloquer" : "Bloquer"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void removeManagedUser(user)}
                              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-danger/25 px-3 text-sm font-medium text-danger hover:bg-danger/5 disabled:opacity-50"
                            >
                              <Trash2 className="size-4" /> Supprimer
                            </button>
                            {busy && <span className="self-center text-xs text-muted">Traitement…</span>}
                          </div>
                        )}
                      </article>
                    );
                  })}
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
