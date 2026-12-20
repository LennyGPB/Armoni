import type { ReactNode } from "react";

/**
 * Le bouton liquide de l'app (armoni-app/src/ui/liquid-button.tsx) : une vague circule dans la
 * pilule et monte au toucher ; le logo du store est dans la goutte. Sans lien, il dit « Bientôt sur ».
 */
export function LiquidButton({
  href,
  store,
  icon,
  quiet = false,
}: {
  href: string;
  store: string;
  icon: ReactNode;
  quiet?: boolean;
}) {
  const wave = quiet ? "#8fd4a9" : "#6ca487";
  const className = `liquid relative isolate flex h-[68px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-1 overflow-hidden rounded-full pr-2.5 pl-4 text-left outline-offset-4 outline-fg select-none focus-visible:outline-2 @[26rem]:pl-6 max-[359px]:flex-none ${
    quiet
      ? "bg-surface text-fg inset-ring inset-ring-fg/12"
      : "bg-[linear-gradient(120deg,#c1e7d0,#8fd4a9_70%)] text-on-accent"
  }`;
  const inside = (
    <>
      <span aria-hidden className="liquid-level absolute inset-0 -z-10">
        <Wave color={wave} opacity={quiet ? 0.08 : 0.35} className="liquid-wave-back -top-1.5" />
        <Wave color={wave} opacity={quiet ? 0.12 : 0.55} className="liquid-wave top-1" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs leading-tight opacity-75">
          {href ? "Installer sur" : "Bientôt sur"}
        </span>
        <span className="block font-display text-base leading-tight font-semibold tracking-tight whitespace-nowrap max-[379px]:text-[15px] @[26rem]:text-xl">
          {store}
        </span>
      </span>
      <span
        className={`liquid-drop grid size-11 shrink-0 place-items-center @[26rem]:size-12 ${
          quiet ? "bg-accent/15 text-accent" : "bg-on-accent text-accent"
        }`}
      >
        {icon}
      </span>
    </>
  );
  return href ? (
    <a href={href} className={className}>
      {inside}
    </a>
  ) : (
    <button type="button" aria-disabled className={className}>
      {inside}
    </button>
  );
}

function Wave({
  color,
  opacity,
  className,
}: {
  color: string;
  opacity: number;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 200 98"
      preserveAspectRatio="none"
      className={`absolute left-0 h-[98px] w-[200%] max-w-none ${className}`}
      style={{ opacity }}
    >
      <path d="M0 7Q25 -5 50 7T100 7T150 7T200 7V98H0Z" fill={color} />
    </svg>
  );
}
