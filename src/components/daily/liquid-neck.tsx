import { cn } from "@/lib/utils";

/**
 * « Col » liquide entre deux blocs de même couleur (`bg-surface`) : la forme se resserre
 * puis s'élargit, comme deux gouttes qui fusionnent. Décoratif.
 */
export function LiquidNeck({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 32"
      preserveAspectRatio="none"
      className={cn("-my-px block h-6 w-28 fill-surface", className)}
    >
      <path d="M0 0H120C88 0 78 9 74 16C78 23 88 32 120 32H0C32 32 42 23 46 16C42 9 32 0 0 0Z" />
    </svg>
  );
}

/**
 * Col liquide dessiné au trait, entre deux blocs à bordure (sans fond) : les deux flancs du col,
 * et une goutte qui respire au milieu. Le creux prend la couleur du fond pour ouvrir les
 * bordures : les deux blocs semblent n'en faire qu'un. Décoratif.
 */
export function OutlineNeck({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative -my-px block h-6 w-28", className)}>
      <svg viewBox="0 0 120 32" preserveAspectRatio="none" className="size-full overflow-visible">
        {/* Le creux du col, couleur du fond : il « ouvre » les bordures des deux blocs. */}
        <path
          d="M0-2H120V0C88 0 78 9 74 16C78 23 88 32 120 32V34H0V32C32 32 42 23 46 16C42 9 32 0 0 0Z"
          className="fill-bg"
        />
        <path
          className="fill-none stroke-fg/15"
          d="M0 0C32 0 42 9 46 16C42 23 32 32 0 32M120 0C88 0 78 9 74 16C78 23 88 32 120 32"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 animate-droplet rounded-full bg-accent/60 motion-reduce:animate-none" />
    </span>
  );
}

/**
 * Col au trait entre deux blocs à bordure posés côte à côte (rangées horizontales) :
 * même principe que `OutlineNeck`, tourné d'un quart de tour. Décoratif.
 */
export function OutlineNeckX({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative -mx-px block h-9 w-4 shrink-0", className)}>
      <svg viewBox="0 0 32 120" preserveAspectRatio="none" className="size-full overflow-visible">
        <path
          d="M-2 0H0C0 32 9 42 16 46C23 42 32 32 32 0H34V120H32C32 88 23 78 16 74C9 78 0 88 0 120H-2Z"
          className="fill-bg"
        />
        <path
          className="fill-none stroke-fg/15"
          d="M0 0C0 32 9 42 16 46C23 42 32 32 32 0M0 120C0 88 9 78 16 74C23 78 32 88 32 120"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}
