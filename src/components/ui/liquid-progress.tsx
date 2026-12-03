import { cva, type VariantProps } from "class-variance-authority";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

const toneVariants = cva("", {
  variants: {
    tone: {
      accent: "text-accent",
      read: "text-module-read",
      food: "text-module-food",
      trip: "text-module-trip",
      sport: "text-module-sport",
      routine: "text-module-routine",
      budget: "text-module-budget",
    },
  },
  defaultVariants: { tone: "accent" },
});

const barSizes = cva("", {
  variants: { size: { sm: "h-2.5", md: "h-4", lg: "h-6" } },
  defaultVariants: { size: "md" },
});

const circleSizes = cva("", {
  variants: { size: { sm: "size-16 text-sm", md: "size-24 text-lg", lg: "size-36 text-2xl" } },
  defaultVariants: { size: "md" },
});

type Tone = NonNullable<VariantProps<typeof toneVariants>["tone"]>;
type Size = "sm" | "md" | "lg";

export type LiquidProgressProps = {
  value: number;
  max?: number;
  shape?: "bar" | "circle";
  tone?: Tone;
  size?: Size;
  /** Nom accessible de la jauge (ex. « Objectif du jour »). */
  label: string;
  /** Valeur lisible, affichée au centre du cercle et annoncée aux lecteurs d'écran. */
  valueText?: string;
  className?: string;
};

/** Seule valeur dynamique autorisée en inline : le niveau de remplissage, consommé par `w-(--fill)` / `h-(--fill)`. */
type FillStyle = CSSProperties & { "--fill": string };

export function LiquidProgress({
  value,
  max = 100,
  shape = "bar",
  tone,
  size,
  label,
  valueText,
  className,
}: LiquidProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  const style: FillStyle = { "--fill": `${percent}%` };

  const a11y = {
    role: "progressbar",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": safeMax,
    "aria-valuenow": clamped,
    "aria-valuetext": valueText,
  } as const;

  if (shape === "circle") {
    return (
      <div
        {...a11y}
        style={style}
        className={cn(
          "relative isolate grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface",
          circleSizes({ size }),
          toneVariants({ tone }),
          className,
        )}
      >
        {/* Liquide : monte du bas, avec deux vagues décalées à la surface. */}
        <div className="absolute inset-x-0 bottom-0 h-(--fill) bg-current transition-[height] duration-700 ease-out motion-reduce:transition-none">
          {percent > 0 && percent < 100 ? (
            <>
              <Wave className="opacity-40 [animation-direction:reverse] [animation-duration:9s]" />
              <Wave />
            </>
          ) : null}
        </div>
        {valueText ? (
          <span
            aria-hidden
            className={cn(
              "relative font-display font-semibold tabular-nums",
              percent >= 55 ? "text-on-accent" : "text-fg",
            )}
          >
            {valueText}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      {...a11y}
      style={style}
      className={cn(
        "relative w-full overflow-hidden rounded-full border border-border bg-surface",
        barSizes({ size }),
        toneVariants({ tone }),
        className,
      )}
    >
      {/* Liquide : avance vers la droite, la surface (bord droit) ondule. */}
      <div className="absolute inset-y-0 left-0 w-(--fill) transition-[width] duration-700 ease-out motion-reduce:transition-none">
        <div className="absolute inset-y-0 right-3 left-0 bg-current" />
        <div className="absolute inset-y-0 right-0 w-3 overflow-hidden">
          <svg
            aria-hidden
            viewBox="0 0 12 40"
            preserveAspectRatio="none"
            className="h-[200%] w-full animate-wave-y fill-current motion-reduce:animate-none"
          >
            <path d="M0 0H6Q12 5 6 10T6 20T6 30T6 40H0Z" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/** Vague horizontale (2 périodes sur 200 % de largeur → boucle sans couture). */
function Wave({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 12"
      preserveAspectRatio="none"
      className={cn(
        "absolute bottom-full left-0 -mb-px h-3 w-[200%] animate-wave fill-current motion-reduce:animate-none",
        className,
      )}
    >
      <path d="M0 6Q25 0 50 6T100 6T150 6T200 6V12H0Z" />
    </svg>
  );
}
