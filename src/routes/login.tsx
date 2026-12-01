import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { authClient, authEnabled } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPending(true);
    const res = await authClient.signIn.email({ email, password, callbackURL: "/shop" });
    setPending(false);
    if (res.error) {
      setError(res.error.message || "Connexion impossible.");
      return;
    }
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

          <h1 className="text-3xl">Connexion</h1>
          <p className="mt-1 text-sm text-muted">
            Retrouvez votre catalogue, vos favoris et votre panier.
          </p>

          {!authEnabled ? (
            <p className="mt-6 text-sm text-muted">La connexion est désactivée.</p>
          ) : (
            <form onSubmit={onSubmit} className="mt-6 space-y-3">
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
                  autoComplete="current-password"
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
                {pending ? "Connexion…" : "Se connecter"}
              </button>
            </form>
          )}

          <p className="mt-5 text-sm text-muted">
            Pas encore de compte?{" "}
            <Link to="/register" className="text-primary underline">
              Créer un compte
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
