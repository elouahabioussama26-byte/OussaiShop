import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Cpu,
  Dumbbell,
  House,
  Shirt,
} from "lucide-react";
import { SignedIn, SignedOut } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/")({ component: Home });

const categories = [
  {
    label: "Sport",
    description: "L'énergie au quotidien",
    icon: Dumbbell,
    surface: "bg-primary text-primary-fg",
    iconSurface: "bg-primary-fg/10",
    muted: "text-primary-fg/70",
  },
  {
    label: "Maison",
    description: "Un intérieur qui vous ressemble",
    icon: House,
    surface: "bg-sand text-ink",
    iconSurface: "bg-ink/5",
    muted: "text-ink/65",
  },
  {
    label: "Mode",
    description: "Les essentiels de votre style",
    icon: Shirt,
    surface: "bg-ink text-bg",
    iconSurface: "bg-bg/10",
    muted: "text-bg/70",
  },
  {
    label: "Tech +",
    description: "Des idées simples et utiles",
    icon: Cpu,
    surface: "bg-accent text-primary-fg",
    iconSurface: "bg-primary-fg/10",
    muted: "text-primary-fg/75",
  },
];

function Home() {
  const { isPending } = useCurrentUserState();

  return (
    <main className="min-h-screen bg-bg text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface shadow-sm">
              <img
                src="/oussai-shop-mark.webp"
                alt=""
                aria-hidden="true"
                className="size-full object-contain"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-xl leading-tight text-primary">
                OussaiShop
              </span>
              <span className="hidden text-xs text-muted sm:block">
                Le choix du quotidien
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2 text-sm">
            {isPending ? (
              <div className="h-10 w-28 animate-pulse rounded-lg bg-line" />
            ) : (
              <>
                <SignedOut>
                  <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center rounded-lg px-3 font-medium text-ink transition-colors hover:bg-bg"
                  >
                    Connexion
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-fg shadow-sm transition-[transform,background-color] duration-150 hover:bg-primary/90 active:scale-[0.96]"
                  >
                    Créer un compte
                    <ArrowUpRight className="size-4" />
                  </Link>
                </SignedOut>
                <SignedIn>
                  <Link
                    to="/shop"
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-fg shadow-sm transition-[transform,background-color] duration-150 hover:bg-primary/90 active:scale-[0.96]"
                  >
                    Entrer dans la boutique
                    <ArrowUpRight className="size-4" />
                  </Link>
                </SignedIn>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-12 sm:pt-16 lg:grid-cols-2 lg:items-center lg:gap-14 lg:py-20">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
            <span className="size-1.5 rounded-full bg-accent" />
            Les essentiels au quotidien
          </p>
          <h1 className="mt-6 text-5xl leading-tight tracking-tight text-ink sm:text-6xl">
            Le quotidien,
            <span className="block text-primary">choisi simplement.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Découvrez une sélection pensée pour vous : du sport à la maison,
            en passant par la mode et la technologie. Trouvez vos essentiels
            au même endroit.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <SignedIn>
              <Link
                to="/shop"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-fg shadow-sm transition-[transform,background-color] duration-150 hover:bg-primary/90 active:scale-[0.96]"
              >
                Découvrir la boutique
                <ArrowUpRight className="size-4" />
              </Link>
            </SignedIn>
            <SignedOut>
              <Link
                to="/register"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-fg shadow-sm transition-[transform,background-color] duration-150 hover:bg-primary/90 active:scale-[0.96]"
              >
                Commencer
                <ArrowUpRight className="size-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-12 items-center rounded-lg border border-line bg-surface px-5 font-medium text-ink transition-colors hover:bg-bg"
              >
                J'ai déjà un compte
              </Link>
            </SignedOut>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5 text-sm text-muted">
            <span>Sport</span>
            <span className="size-1 rounded-full bg-line" />
            <span>Maison</span>
            <span className="size-1 rounded-full bg-line" />
            <span>Mode</span>
            <span className="size-1 rounded-full bg-line" />
            <span>Tech +</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <article
                key={category.label}
                className={`group flex min-h-44 flex-col justify-between overflow-hidden rounded-2xl p-4 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-md sm:min-h-52 sm:p-5 ${category.surface}`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`grid size-11 place-items-center rounded-xl ${category.iconSurface}`}
                  >
                    <Icon className="size-5" strokeWidth={1.8} />
                  </span>
                  <span className="text-xs font-semibold tracking-widest opacity-60">
                    0{index + 1}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl">{category.label}</h2>
                    <ArrowUpRight className="size-4 shrink-0 opacity-60 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <p className={`mt-1 text-sm leading-snug ${category.muted}`}>
                    {category.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
