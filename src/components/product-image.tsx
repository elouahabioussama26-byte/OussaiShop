import { useState } from "react";
import { ProductMark } from "@/components/product-mark";

export function ProductImage({
  imageUrl,
  imageAlt,
  hue,
  category,
  name,
  large = false,
}: {
  imageUrl?: string;
  imageAlt?: string;
  hue: string;
  category: string;
  name: string;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return <ProductMark hue={hue} category={category} name={name} large={large} />;
  }

  return (
    <div className={`relative w-full overflow-hidden bg-sand ${large ? "h-72" : "h-44"}`}>
      <img
        src={imageUrl}
        alt={imageAlt || name}
        loading={large ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
      />
      <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink shadow-sm">
        {category}
      </span>
    </div>
  );
}
