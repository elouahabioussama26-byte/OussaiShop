import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { authClient, authEnabled, GROK_PROVIDERS, signIn } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onOAuthSignIn(providerId: string) {
    setError("");
    setPending(true);
    try {
      await signIn(providerId, { callbackURL: "/shop" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion avec ce fournisseur impossible.");
      setPending(false);
    }
  }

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
    <main className="grid min-h-screen place-items-center bg-bg px-4">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6">
        <p className="font-display text-2xl text-primary">OussaiShop</p>
        <h1 className="mt-2 text-3xl">Connexion</h1>
        <p className="mt-1 text-sm text-muted">Retrouvez votre catalogue, vos favoris et votre panier.</p>
        {!authEnabled ? (
          <p className="mt-6 text-sm text-muted">La connexion est désactivée.</p>
        ) : (
          <>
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
            <div className="my-5 h-px bg-line" />
            <div className="space-y-2">
              {GROK_PROVIDERS.map((p) => (
                <button
                  key={p.providerId}
                  type="button"
                  onClick={() => void onOAuthSignIn(p.providerId)}
                  disabled={pending}
                  className="min-h-11 w-full rounded-md border border-line bg-surface hover:bg-bg disabled:opacity-60"
                >
                  Continuer avec {p.label}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="mt-5 text-sm text-muted">
          Pas encore de compte ?{" "}
          <Link to="/register" className="text-primary underline">
            Créer un compte
          </Link>
        </p>
      </div>
    </main>
  );
}
