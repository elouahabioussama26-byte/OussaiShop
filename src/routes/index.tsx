import { createFileRoute, Link } from "@tanstack/react-router";
import { SignedIn, SignedOut } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { isPending } = useCurrentUserState();
  return (
    <main className="min-h-screen bg-bg text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="font-display text-2xl text-primary">OussaiShop</span>
        <div className="flex gap-2 text-sm">
          {isPending ? (
            <div className="h-10 w-24 animate-pulse rounded-md bg-line" />
          ) : (
            <>
              <SignedOut>
                <Link to="/login" className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface">
                  Connexion
                </Link>
                <Link to="/register" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-fg">
                  Créer un compte
                </Link>
              </SignedOut>
              <SignedIn>
                <Link to="/shop" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-fg">
                  Entrer dans la boutique
                </Link>
              </SignedIn>
            </>
          )}
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2 md:items-center">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Marketplace</p>
          <h1 className="mt-3 text-4xl leading-tight md:text-5xl">Le quotidien, choisi simplement.</h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Sport, maison, mode et électronique. Consultez un produit, gardez-le en favori, ajoutez-le au panier et laissez un avis.
          </p>
          <SignedOut>
            <Link to="/register" className="mt-8 inline-flex min-h-11 items-center rounded-md bg-accent px-5 text-primary-fg">
              Commencer
            </Link>
          </SignedOut>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            ["Sport", "bg-primary text-primary-fg"],
            ["Maison", "bg-sand text-ink"],
            ["Mode", "bg-ink text-primary-fg"],
            ["Tech", "bg-accent text-primary-fg"],
          ].map(([label, cls]) => (
            <div key={label} className={`flex h-36 items-end rounded-lg p-4 font-display text-2xl ${cls}`}>
              {label}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
