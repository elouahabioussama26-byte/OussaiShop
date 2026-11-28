import { useEffect, useRef, useState } from "react";
import { ProductMark } from "@/components/product-mark";
import { getProductImage } from "@/lib/shop.functions";

export function ProductImage({
  imageUrl,
  imageAlt,
  productId,
  hasUploadedImage = false,
  hue,
  category,
  name,
  large = false,
}: {
  imageUrl?: string;
  imageAlt?: string;
  productId?: string;
  hasUploadedImage?: boolean;
  hue: string;
  category: string;
  name: string;
  large?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadedAlt, setUploadedAlt] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setUploadedUrl(null);
    setUploadedAlt(null);
    setFailed(false);

    if (imageUrl || !hasUploadedImage || !productId) return;

    let active = true;
    let requested = false;
    const load = async () => {
      if (requested) return;
      requested = true;
      try {
        const result = await getProductImage({ data: { productId } });
        if (!active) return;
        if (result.imageUrl) {
          setUploadedUrl(result.imageUrl);
          setUploadedAlt(result.imageAlt);
        } else {
          setFailed(true);
        }
      } catch {
        if (active) setFailed(true);
      }
    };

    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      void load();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void load();
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(element);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [imageUrl, hasUploadedImage, productId]);

  const source = imageUrl || uploadedUrl;

  if (!source && (!hasUploadedImage || failed)) {
    return <ProductMark hue={hue} category={category} name={name} large={large} />;
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-sand ${large ? "h-72" : "h-44"}`}
    >
      {source ? (
        <img
          src={source}
          alt={imageAlt || uploadedAlt || name}
          loading={large ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
        />
      ) : (
        <div className="grid h-full place-items-center bg-bg text-sm text-muted">
          Chargement de l'image…
        </div>
      )}
      <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink shadow-sm">
        {category}
      </span>
    </div>
  );
}
