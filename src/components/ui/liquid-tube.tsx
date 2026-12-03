import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";
import type { ModuleTone } from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

/** Seule valeur dynamique autorisée en inline : le remplissage, consommé par les classes `(--fill)`. */
type FillStyle = CSSProperties & { "--fill": string; "--tube"?: string };

export type LiquidTubeTone = "accent" | ModuleTone;

const SOLID: Record<LiquidTubeTone, string> = {
  accent: "bg-accent",
  ...Object.fromEntries(
    Object.entries(MODULE_TONE_CLASSES).map(([tone, classes]) => [tone, classes.solid]),
  ),
} as Record<LiquidTubeTone, string>;

/**
 * Tube de verre qui se remplit de liquide (vague qui défile), avec une goutte vivante en tête
 * qui avance avec un effet ressort et rebondit à chaque changement de valeur.
 * Jamais vide : une goutte est toujours visible. Utilisé par l'onboarding et les modules.
 */
export function LiquidTube({
  percent,
  label,
  valueText,
  tone = "accent",
  bounceKey,
  color,
  className,
}: {
  /** Remplissage, de 0 à 100. */
  percent: number;
  /** Nom accessible de la jauge. */
  label: string;
  valueText?: string;
  tone?: LiquidTubeTone;
  /** Change à chaque étape : déclenche le rebond de la goutte (par défaut, la valeur arrondie). */
  bounceKey?: number;
  /** Couleur libre (#rrggbb, ex. celle de la couverture) : remplace la couleur du ton. */
  color?: string | null;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, percent));
  const style: FillStyle = { "--fill": `${clamped}%`, ...(color ? { "--tube": color } : {}) };
  const spring = "duration-700 ease-[cubic-bezier(0.3,1.2,0.5,1)] motion-reduce:transition-none";
  const solid = color ? "bg-(--tube)" : SOLID[tone];
  const bounce = bounceKey ?? Math.round(clamped);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-valuetext={valueText ?? label}
      style={style}
      className={cn(
        "relative h-3.5 w-full rounded-full border border-border bg-surface inset-shadow-glass",
        className,
      )}
    >
      {/* Liquide : largeur animée (ressort), vague claire qui défile à l'intérieur. */}
      <div className="absolute inset-0.5 overflow-hidden rounded-full">
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[max(var(--fill),0.75rem)] overflow-hidden rounded-full transition-[width]",
            solid,
            spring,
          )}
        >
          <svg
            aria-hidden
            viewBox="0 0 40 10"
            preserveAspectRatio="none"
            className="absolute inset-y-0 left-0 h-full w-[200%] animate-wave fill-bg opacity-20 [animation-duration:3s] motion-reduce:animate-none"
          >
            <path d="M0 6Q5 2 10 6T20 6T30 6T40 6V10H0Z" />
          </svg>
        </div>
      </div>
      {/* Goutte vivante en tête. */}
      <span
        aria-hidden
        className={cn(
          "absolute top-1/2 left-[max(var(--fill),0.75rem)] -translate-x-3/4 -translate-y-1/2 transition-[left]",
          spring,
        )}
      >
        <span
          className={cn(
            "block size-6 rounded-full",
            bounce % 2 === 0 ? "animate-squish-in" : "animate-squish-out",
            "motion-reduce:animate-none",
          )}
        >
          <span
            className={cn(
              "block size-full animate-blob rounded-blob ring-4 inset-shadow-button ring-bg motion-reduce:animate-none",
              solid,
            )}
          />
        </span>
      </span>
    </div>
  );
}
