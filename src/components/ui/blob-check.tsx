import { BUBBLE_BODY, type BubbleTone } from "@/components/home/module-icon-3d";
import type { ComponentType, SVGProps } from "react";

import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

/**
 * Case à cocher en petit blob : un contour qui ondule doucement ; au tap, la matière de
 * l'entité (couleur du module) le remplit et une coche embossée apparaît. Au survol, un
 * aperçu de matière. Décoratif : à placer dans un bouton `group` qui porte le libellé.
 */
export function BlobCheck({
  tone,
  done,
  className,
}: {
  tone: BubbleTone;
  done: boolean;
  className?: string;
}) {
  const text = tone === "entity" ? "text-accent" : MODULE_TONE_CLASSES[tone].text;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 shrink-0 place-items-center transition-[scale] duration-200 group-active:scale-90 motion-reduce:transition-none",
        text,
        className,
      )}
    >
      <span
        className={cn(
          "relative grid size-7 animate-morph-lively place-items-center rounded-blob border-2 transition-[border-color] duration-200 [animation-delay:-3s] motion-reduce:animate-none motion-reduce:transition-none",
          done ? "border-transparent" : "border-current/50 group-hover:border-current",
        )}
      >
        {/* La matière : grossit depuis le centre, avec un léger rebond. */}
        <span
          className={cn(
            "absolute -inset-0.5 rounded-[inherit] bg-linear-145 inset-shadow-relief transition-transform duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none",
            BUBBLE_BODY[tone],
            done ? "scale-100" : "scale-0 group-hover:scale-40",
          )}
        >
          <span className="absolute inset-0 rounded-[inherit] bg-radial-[at_32%_26%] from-entity-highlight via-transparent via-45% to-transparent" />
        </span>
        {/* Coche embossée : une ombre en creux, puis le trait nacré. */}
        <span
          className={cn(
            "relative grid place-items-center transition-[opacity,scale] duration-200 motion-reduce:transition-none",
            done ? "scale-100 opacity-100" : "scale-50 opacity-0",
          )}
        >
          <CheckIcon
            strokeWidth={2.75}
            className="col-start-1 row-start-1 size-4 translate-x-px translate-y-px text-black/40"
          />
          <CheckIcon strokeWidth={2.75} className="col-start-1 row-start-1 size-4 text-white" />
        </span>
      </span>
    </span>
  );
}

/**
 * Blob d'action (ex. lancer la séance) : toujours rempli de matière, pictogramme embossé.
 * Même gabarit que la case à cocher. Décoratif : à placer dans un lien ou bouton `group`.
 */
export function BlobAction({
  tone,
  icon: Icon,
  className,
}: {
  tone: BubbleTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 shrink-0 place-items-center transition-[scale] duration-200 group-hover:scale-105 group-active:scale-90 motion-reduce:transition-none",
        className,
      )}
    >
      <span
        className={cn(
          "relative grid size-8 animate-morph-lively place-items-center rounded-blob bg-linear-145 inset-shadow-relief [animation-delay:-5s] motion-reduce:animate-none",
          BUBBLE_BODY[tone],
        )}
      >
        <span className="absolute inset-0 rounded-[inherit] bg-radial-[at_32%_26%] from-entity-highlight via-transparent via-45% to-transparent" />
        <Icon className="relative col-start-1 row-start-1 size-3.5 translate-x-px translate-y-px text-black/40" />
        <Icon className="relative col-start-1 row-start-1 size-3.5 text-white" />
      </span>
    </span>
  );
}
