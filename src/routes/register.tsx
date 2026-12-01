import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { authClient, authEnabled } from "@/lib/auth/client";
import { ensureProfile } from "@/lib/shop.functions";

export const Route = createFileRoute("/register")({ component: Register });

function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPending(true);
    const res = await authClient.signUp.email({
      name,
      email,
      password,
      callbackURL: "/shop",
    });
    if (res.error) {
      setPending(false);
      setError(res.error.message || "Inscription impossible.");
      return;
    }
    try {
      await ensureProfile({ data: { displayName: name } });
    } catch {
      /* The profile is created lazily on the next authenticated request. */
    }
    setPending(false);
    await navigate({ to: "/shop" });
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-8">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Retour à l'accueil
        </Link>
        <section className="rounded-xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex justify-center">
            <img
              src="/oussai-shop-brand.webp"
              alt="OussaiShop"
              className="h-auto w-56 max-w-full object-contain"
            />
          </div>
          <h1 className="text-3xl">Créer un compte</h1>
        {!authEnabled ? (
          <p className="mt-6 text-sm text-muted">L'inscription est désactivée.</p>
        ) : (
          <>
            <form onSubmit={onSubmit} className="mt-6 space-y-3">
              <label className="block text-sm">
                Nom
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-primary"
                />
              </label>
              <label className="block text-sm">
                E-mail
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-primary"
                />
              </label>
              <label className="block text-sm">
                Mot de passe
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-primary"
                />
              </label>
              {error && <p className="text-sm text-danger">{error}</p>}
              <button
                type="submit"
                disabled={pending}
                className="min-h-11 w-full rounded-md bg-primary text-primary-fg disabled:opacity-60"
              >
                {pending ? "Création…" : "S'inscrire"}
              </button>
            </form>
          </>
        )}
        <p className="mt-5 text-sm text-muted">
          Déjà inscrit ?{" "}
          <Link to="/login" className="text-primary underline">
            Se connecter
          </Link>
        </p>
        </section>
      </div>
    </main>
  );
}
