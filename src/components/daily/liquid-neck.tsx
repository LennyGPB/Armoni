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
