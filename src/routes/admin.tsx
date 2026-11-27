import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShopShell } from "@/components/shop-shell";
import { createProduct, getProfile } from "@/lib/shop.functions";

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
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getProfile().then((p) => {
      if (!p) return;
      if (p.role !== "admin") {
        setAllowed(false);
        return;
      }
      setAllowed(true);
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await createProduct({ data: form });
      setMessage("Produit publié.");
      setForm(empty);
      await navigate({ to: "/product/$id", params: { id: String(res.id) } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publication impossible.");
    }
  }

  return (
    <ShopShell title="Publier un produit">
      {allowed === null && <p className="text-muted">Vérification du compte…</p>}
      {allowed === false && (
        <p className="max-w-lg text-muted">
          Cet espace est réservé à l'administrateur. Inscrivez-vous avec le code OUSSAI-ADMIN pour publier des produits.
        </p>
      )}
      {allowed && (
        <form onSubmit={onSubmit} className="grid max-w-xl gap-3">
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
              {["Sport", "Maison", "Électronique", "Mode"].map((c) => (
                <option key={c}>{c}</option>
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
          {error && <p className="text-sm text-danger">{error}</p>}
          {message && <p className="text-sm text-primary">{message}</p>}
          <button type="submit" className="min-h-11 rounded-md bg-primary text-primary-fg">
            Publier dans la boutique
          </button>
        </form>
      )}
    </ShopShell>
  );
}

const input = "mt-1 w-full rounded-md border border-line bg-surface px-3 py-2.5";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}
