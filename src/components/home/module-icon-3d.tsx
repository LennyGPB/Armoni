import type { ComponentType, SVGProps } from "react";

import { cn } from "@/lib/utils";
import type { ModuleTone } from "@/modules/registry";

/**
 * Icône « 3D » d'un module, dans la D.A. de l'entité FLUID : une bulle mate qui ondule
 * (nacre → couleur du module → profondeur), reflet interne doux, relief en creux, et le
 * pictogramme du module embossé dessus.
 * Toujours mat, sans halo. Décoratif.
 */

/** Dégradés complets par couleur (chaînes entières : détectables par Tailwind). */
/** `entity` : la matière même de l'entité FLUID (suit l'accent choisi). */
export type BubbleTone = ModuleTone | "entity";

const BLOB: Record<BubbleTone, { body: string }> = {
  entity: { body: "from-entity-pearl via-entity-tint to-entity-deep" },
  read: {
    body: "from-[color-mix(in_oklab,var(--color-module-read)_35%,white)] via-module-read to-[color-mix(in_oklab,var(--color-module-read)_55%,black)]",
  },
  food: {
    body: "from-[color-mix(in_oklab,var(--color-module-food)_35%,white)] via-module-food to-[color-mix(in_oklab,var(--color-module-food)_55%,black)]",
  },
  trip: {
    body: "from-[color-mix(in_oklab,var(--color-module-trip)_35%,white)] via-module-trip to-[color-mix(in_oklab,var(--color-module-trip)_55%,black)]",
  },
  sport: {
    body: "from-[color-mix(in_oklab,var(--color-module-sport)_35%,white)] via-module-sport to-[color-mix(in_oklab,var(--color-module-sport)_55%,black)]",
  },
  routine: {
    body: "from-[color-mix(in_oklab,var(--color-module-routine)_35%,white)] via-module-routine to-[color-mix(in_oklab,var(--color-module-routine)_55%,black)]",
  },
  budget: {
    body: "from-[color-mix(in_oklab,var(--color-module-budget)_35%,white)] via-module-budget to-[color-mix(in_oklab,var(--color-module-budget)_55%,black)]",
  },
};

export function ModuleIcon3D({
  tone,
  icon: Icon,
  className,
}: {
  tone: BubbleTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  className?: string;
}) {
  const colors = BLOB[tone];
  return (
    <div aria-hidden className={cn("isolate", className)}>
      <div className="relative size-full animate-float [animation-duration:7s] motion-reduce:animate-none">
        {/* La bulle : même matière que l'entité, à la couleur du module. */}
        <div
          className={cn(
            "absolute inset-0 animate-morph rounded-blob bg-linear-145 inset-shadow-relief motion-reduce:animate-none",
            colors.body,
          )}
        >
          <div className="absolute inset-0 rounded-[inherit] bg-radial-[at_32%_26%] from-entity-highlight via-transparent via-45% to-transparent" />
        </div>
        {/* Pictogramme embossé : une ombre en creux, puis le trait nacré. */}
        <div className="absolute inset-0 grid place-items-center">
          <Icon className="col-start-1 row-start-1 size-[42%] translate-x-px translate-y-px text-black/25" />
          <Icon className="col-start-1 row-start-1 size-[42%] text-white/90" />
        </div>
      </div>
    </div>
  );
}

/** Dégradé de la matière, par couleur (réutilisé par les cases à cocher en blob). */
export const BUBBLE_BODY: Record<BubbleTone, string> = Object.fromEntries(
  Object.entries(BLOB).map(([tone, value]) => [tone, value.body]),
) as Record<BubbleTone, string>;
