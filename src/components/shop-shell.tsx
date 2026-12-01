import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { RedirectToSignIn, UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { ensureProfile, getProfile, type Profile } from "@/lib/shop.functions";

export function ShopShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const { user, isPending } = useCurrentUserState();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const existing = await getProfile();
      const next = existing ?? (await ensureProfile({ data: {} }));
      if (!cancelled) setProfile(next);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-bg">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="h-10 w-40 animate-pulse rounded-md bg-line" />
        </div>
      </div>
    );
  }
  if (!user) return <img src="/oussai-cart.svg" alt="" aria-hidden="true" className="h-8 w-8 shrink-0 object-contain" />;

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="sticky top-0 z-20 border-b border-primary/20 bg-primary text-primary-fg shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link
            to="/shop"
            className="mr-auto flex items-center gap-2 font-display text-xl text-primary-fg"
          >
            <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary-fg p-0.5 shadow-sm">
              <img
                src="/oussai-shop-mark.webp"
                alt=""
                aria-hidden="true"
                className="size-full object-contain"
              />
            </span>
            <span>OussaiShop</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link
              to="/shop"
              className="rounded-lg px-3 py-2 text-primary-fg/85 transition-colors hover:bg-primary-fg/10 hover:text-primary-fg"
            >
              Produits
            </Link>
            <Link
              to="/wishlist"
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-primary-fg/85 transition-colors hover:bg-primary-fg/10 hover:text-primary-fg"
            >
              <Heart className="size-4" />
              <span className="hidden sm:inline">Favoris</span>
            </Link>
            <Link
              to="/cart"
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-primary-fg/85 transition-colors hover:bg-primary-fg/10 hover:text-primary-fg"
            >
              <ShoppingBag className="size-4" />
              <span className="hidden sm:inline">Panier</span>
            </Link>
            {profile?.role === "admin" && (
              <Link
                to="/admin"
                className="rounded-lg px-3 py-2 font-medium text-primary-fg transition-colors hover:bg-primary-fg/10"
              >
                Admin
              </Link>
            )}
          </nav>
          <UserButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {title && <h1 className="mb-5 text-3xl text-ink">{title}</h1>}
        {children}
      </main>
    </div>
  );
}
