const hues: Record<string, { bg: string; fg: string; band: string }> = {
  forest: { bg: "bg-primary", fg: "text-primary-fg", band: "bg-primary-fg/15" },
  sand: { bg: "bg-sand", fg: "text-ink", band: "bg-ink/8" },
  ink: { bg: "bg-ink", fg: "text-primary-fg", band: "bg-primary-fg/12" },
  clay: { bg: "bg-accent", fg: "text-primary-fg", band: "bg-primary-fg/15" },
};

export function ProductMark({
  hue,
  category,
  name,
  large = false,
}: {
  hue: string;
  category: string;
  name: string;
  large?: boolean;
}) {
  const tone = hues[hue] ?? hues.forest;
  const initial = name.slice(0, 1).toUpperCase();
  return (
    <div className={`relative flex ${large ? "h-72" : "h-44"} w-full items-end overflow-hidden ${tone.bg} ${tone.fg}`}>
      <div className={`absolute -right-6 -top-8 h-28 w-28 rounded-full ${tone.band}`} />
      <div className={`absolute left-6 top-6 h-16 w-16 rounded-full border border-current opacity-30`} />
      <div className="relative flex w-full items-end justify-between px-4 pb-4">
        <span className={`${large ? "text-6xl" : "text-4xl"} font-display leading-none`}>{initial}</span>
        <span className="rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink">{category}</span>
      </div>
    </div>
  );
}
