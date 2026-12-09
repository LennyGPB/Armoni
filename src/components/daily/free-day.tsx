import { SunIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * « Journée libre » : pastille affichée quand aucune tâche n'est prévue (à la place d'une phrase).
 * `linked` : la bulle de pensée de l'entité (verre flottant, contour organique, petite bulle
 * 3D au soleil), reliée au blob par des gouttes (`ThoughtDrops`).
 */
export function FreeDayPill({
  label,
  linked = false,
  className,
}: {
  label: string;
  linked?: boolean;
  className?: string;
}) {
  if (!linked)
    return (
      <span
        className={cn(
          "inline-flex h-9 items-center gap-2.5 rounded-full border border-accent/25 bg-accent/10 pr-4 pl-3 text-sm font-semibold text-accent",
          className,
        )}
      >
        <span
          aria-hidden
          className="size-3.5 rotate-45 animate-blob rounded-drop border-2 border-current motion-reduce:animate-none"
        />
        {label}
      </span>
    );

  return (
    // Bulle de verre qui flotte : la pensée de l'entité.
    <span
      className={cn(
        "relative inline-flex h-11 -translate-y-2 animate-float items-center gap-2.5 rounded-[24px_22px_26px_20px/22px_26px_20px_24px] border border-fg/10 bg-surface/60 pr-5 pl-2 text-sm font-semibold text-fg inset-shadow-glass backdrop-blur-xl [animation-duration:8s] motion-reduce:animate-none",
        className,
      )}
    >
      {/* Bulle 3D : un soleil en relief, dans la matière de l'entité. */}
      <span
        aria-hidden
        className="relative grid size-7 shrink-0 animate-morph place-items-center rounded-blob bg-linear-145 from-entity-pearl via-entity-tint to-entity-deep inset-shadow-relief motion-reduce:animate-none"
      >
        <span className="absolute inset-0 rounded-[inherit] bg-radial-[at_30%_25%] from-entity-highlight via-transparent via-50% to-transparent" />
        <SunIcon className="relative size-4 text-white drop-shadow-[0_1px_0_rgb(0_0_0/0.25)]" />
      </span>
      {label}
    </span>
  );
}

/** Les trois gouttes de la bulle de pensée : de plus en plus grosses, de plus en plus haut. */
const THOUGHT_DROPS = [
  "bottom-4 left-0 size-1.5 [animation-delay:0ms]",
  "bottom-6 left-2.5 size-2.5 [animation-delay:350ms]",
  "bottom-8.5 left-6.5 size-3.5 [animation-delay:700ms]",
];

/**
 * Bulle de pensée liquide entre l'entité et la pastille : trois gouttes, dans la matière de
 * l'entité, montent en diagonale vers la bulle de verre et respirent l'une après l'autre.
 * Décoratif. Se place entre l'entité et la pastille, dans un conteneur `flex items-center`.
 */
export function ThoughtDrops() {
  return (
    <span aria-hidden className="relative -ml-1 h-14 w-12 shrink-0">
      {THOUGHT_DROPS.map((position) => (
        <span
          key={position}
          className={cn(
            "absolute animate-droplet rounded-full bg-linear-145 from-entity-pearl via-entity-tint to-entity-deep inset-shadow-relief motion-reduce:animate-none",
            position,
          )}
        />
      ))}
    </span>
  );
}
