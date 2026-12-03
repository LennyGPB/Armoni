import Link from "next/link";
import type { ComponentType, CSSProperties, SVGProps } from "react";

import { cn } from "@/lib/utils";
import type { ModuleTone } from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

/** Seule valeur dynamique autorisée en inline : le niveau du liquide, consommé par `h-(--fill)`. */
type FillStyle = CSSProperties & { "--fill": string };

export type ModuleCardProps = {
  href?: string;
  tone: ModuleTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  /** Info principale (ex. le livre en cours). */
  title: string;
  /** Ligne de détail (ex. « Encore ~4 soirs »). */
  detail?: string;
  /** Chiffre en bas (ex. « 42 % »). */
  figure?: string;
  /** Remplissage liquide 0–100 quand une progression a du sens. */
  fill?: number | null;
  muted?: boolean;
  /** md : carte fixe de la rangée d'accueil ; lg : grande carte pleine largeur (page Modules). */
  size?: "md" | "lg";
};

/**
 * Carte de module pour l'accueil : taille fixe, forme bulle, couleur du module ;
 * un liquide (vague animée) monte selon la progression. Utilisée par chaque module
 * dans sa `HomeCard`, et pour les modules « Bientôt ».
 */
export function ModuleCard({
  href,
  tone,
  icon: Icon,
  label,
  title,
  detail,
  figure,
  fill = null,
  muted = false,
  size = "md",
}: ModuleCardProps) {
  const lg = size === "lg";
  const colors = MODULE_TONE_CLASSES[tone];
  const style: FillStyle = { "--fill": `${Math.min(100, Math.max(0, fill ?? 0))}%` };

  const body = (
    <>
      {fill !== null ? (
        <div
          aria-hidden
          className={cn(
            // À 0 %, le liquide est vide : seule la vague ondule, posée tout en bas de la carte.
            "absolute inset-x-0 bottom-0 h-(--fill) transition-[height] duration-700 ease-out motion-reduce:transition-none",
            colors.soft,
          )}
        >
          {/* Deux vagues décalées qui défilent en sens inverse : la houle se voit nettement. */}
          <svg
            viewBox="0 0 200 12"
            preserveAspectRatio="none"
            className={cn(
              "absolute bottom-full left-0 -mb-px h-5 w-[200%] animate-wave fill-current opacity-25 [animation-direction:reverse] [animation-duration:4.5s] motion-reduce:animate-none",
              colors.text,
            )}
          >
            <path d="M0 4Q25 12 50 4T100 4T150 4T200 4V12H0Z" />
          </svg>
          <svg
            viewBox="0 0 200 12"
            preserveAspectRatio="none"
            className={cn(
              "absolute bottom-full left-0 -mb-px h-4 w-[200%] animate-wave fill-current opacity-15 [animation-duration:3s] motion-reduce:animate-none",
              colors.text,
            )}
          >
            <path d="M0 6Q25 0 50 6T100 6T150 6T200 6V12H0Z" />
          </svg>
        </div>
      ) : null}
      <div className={cn("relative flex h-full flex-col justify-between", lg ? "p-6" : "p-4")}>
        <div className="flex flex-col gap-2">
          {lg ? (
            <span className={cn("flex items-center gap-2.5 text-sm font-semibold", colors.text)}>
              {/* Grande carte : l'icône dans un blob vivant, comme l'en-tête des modules. */}
              <span className="relative grid size-10 place-items-center">
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-0 animate-blob rounded-blob motion-reduce:animate-none",
                    colors.soft,
                  )}
                />
                <Icon className="relative size-5" />
              </span>
              {label}
            </span>
          ) : (
            <span className={cn("flex items-center gap-1.5 text-xs font-semibold", colors.text)}>
              <Icon className="size-4" />
              {label}
            </span>
          )}
          <span
            className={cn(
              "line-clamp-2 font-display leading-tight font-semibold",
              lg ? "text-2xl tracking-tight" : "text-lg",
              muted && "text-soft",
            )}
          >
            {title}
          </span>
          {detail ? (
            <span className={cn("line-clamp-2 text-muted", lg ? "text-sm" : "text-xs")}>
              {detail}
            </span>
          ) : null}
        </div>
        {figure ? (
          <span
            className={cn(
              "font-display font-semibold tabular-nums",
              lg ? "text-4xl" : "text-2xl",
              colors.text,
            )}
          >
            {figure}
          </span>
        ) : null}
      </div>
    </>
  );

  const shell = cn(
    "relative block shrink-0 snap-start overflow-hidden border border-border bg-surface",
    lg ? "h-60 w-full rounded-4xl" : "h-44 w-49 rounded-bubble",
    "transition-[border-color,scale] duration-200 motion-reduce:transition-none",
  );

  return href ? (
    <Link
      href={href}
      style={style}
      className={cn(
        shell,
        "outline-none hover:border-fg/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]",
      )}
    >
      {body}
    </Link>
  ) : (
    <div style={style} className={shell}>
      {body}
    </div>
  );
}
