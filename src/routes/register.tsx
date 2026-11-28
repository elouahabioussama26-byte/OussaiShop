import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { authClient, authEnabled } from "@/lib/auth/client";
import { ensureProfile } from "@/lib/shop.functions";

export const Route = createFileRoute("/register")({ component: Register });

function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminBootstrapToken, setAdminBootstrapToken] = useState("");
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
      await ensureProfile({
        data: { displayName: name, adminBootstrapToken: adminBootstrapToken || undefined },
      });
    } catch {
      /* The profile is created lazily on the next authenticated request. */
    }
    setPending(false);
    await navigate({ to: "/shop" });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-bg px-4 py-8">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6">
        <p className="font-display text-2xl text-primary">OussaiShop</p>
        <h1 className="mt-2 text-3xl">Créer un compte</h1>
        {!authEnabled ? (
          <p className="mt-6 text-sm text-muted">L'inscription est désactivée.</p>
        ) : (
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
            <label className="block text-sm">
              Clé d'initialisation administrateur <span className="text-muted">(facultatif)</span>
              <input
                type="password"
                autoComplete="off"
                value={adminBootstrapToken}
                onChange={(e) => setAdminBootstrapToken(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-primary"
              />
            </label>
            <p className="text-xs text-muted">
              La clé privée, configurée par le propriétaire du serveur, ne peut être utilisée qu'une seule fois pour créer le premier administrateur.
            </p>
            {error && <p className="text-sm text-danger">{error}</p>}
            <button
              type="submit"
              disabled={pending}
              className="min-h-11 w-full rounded-md bg-primary text-primary-fg disabled:opacity-60"
            >
              {pending ? "Création…" : "S'inscrire"}
            </button>
          </form>
        )}
        <p className="mt-5 text-sm text-muted">
          Déjà inscrit ?{" "}
          <Link to="/login" className="text-primary underline">
            Se connecter
          </Link>
        </p>
      </div>
    </main>
  );
}
