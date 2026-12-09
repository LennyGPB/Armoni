import Link from "next/link";
import type { ComponentType, CSSProperties, SVGProps } from "react";

import { ArrowRightIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { ModuleTone } from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

import { ModuleIcon3D } from "./module-icon-3d";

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
  /** md : carte fixe de la rangée d'accueil ; lg : carte de grille (page Modules), largeur de sa colonne. */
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
      {/* La bulle du module (matière de l'entité, pictogramme en relief), en haut à droite. */}
      <ModuleIcon3D
        tone={tone}
        icon={Icon}
        className={cn(
          "absolute",
          lg ? "top-4 right-5 size-18" : "top-3.5 right-3.5 size-14",
          muted && "opacity-50 grayscale-[0.5]",
        )}
      />
      <div className={cn("relative flex h-full flex-col justify-between", lg ? "p-5" : "p-4")}>
        <span
          className={cn(
            "flex items-center gap-2 pt-1 font-semibold",
            lg ? "text-sm" : "text-xs",
            colors.text,
          )}
        >
          {/* Une goutte à la couleur du module, puis son nom. */}
          <span
            aria-hidden
            className={cn("size-2 shrink-0 rotate-45 rounded-drop", colors.solid)}
          />
          {label}
        </span>
        <div className="flex flex-col gap-1">
          {figure ? (
            <span
              className={cn(
                "font-display font-semibold tabular-nums",
                lg ? "text-2xl" : "text-xl",
                colors.text,
              )}
            >
              {figure}
            </span>
          ) : null}
          <span
            className={cn(
              "line-clamp-2 font-display leading-tight font-semibold tracking-tight",
              lg ? "text-xl" : "text-base",
              muted && "text-soft",
            )}
          >
            {title}
          </span>
          {detail || href ? (
            <span className="flex items-center gap-2">
              <span
                className={cn("min-w-0 flex-1 truncate text-muted", lg ? "text-sm" : "text-xs")}
              >
                {detail}
              </span>
              {href ? (
                <ArrowRightIcon
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5",
                    colors.text,
                  )}
                />
              ) : null}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  const shell = cn(
    // Pas de fond : juste une bordure à la couleur du module (et le liquide qui monte).
    "group relative block shrink-0 snap-start overflow-hidden border bg-transparent",
    colors.border,
    lg ? "h-44 w-full rounded-4xl" : "h-44 w-49 rounded-bubble",
    "transition-[border-color,scale] duration-200 motion-reduce:transition-none",
  );

  return href ? (
    <Link
      href={href}
      style={style}
      className={cn(
        shell,
        "outline-none hover:border-fg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]",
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
