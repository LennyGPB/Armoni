"use client";

import { cn } from "@/lib/utils";

import { BlobPlus } from "./blob-plus";
import { ArrowRightIcon } from "./icons";

/**
 * Action principale « ajouter » : grosse pilule d'accent, « + » en goutte qui tourne au survol,
 * flèche qui avance. `loading` : la goutte pulse et le bouton est désactivé.
 */
export function AddActionButton({
  label,
  onClick,
  loading = false,
  glass = false,
  size = "md",
  className,
}: {
  label: string;
  onClick: () => void;
  loading?: boolean;
  /** Verre dépoli vert (bouton flottant posé sur le contenu) au lieu de l'aplat d'accent. */
  glass?: boolean;
  /** sm : version plus compacte (bouton flottant). */
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading || undefined}
      className={cn(
        "group flex items-center rounded-full",
        size === "sm" ? "h-13 gap-2.5 pr-5 pl-2" : "h-16 gap-3 pr-6 pl-2.5 sm:min-w-64",
        glass
          ? "border border-accent/35 bg-accent/20 text-fg inset-shadow-glass backdrop-blur-xl backdrop-saturate-150 hover:bg-accent/28"
          : "bg-accent text-on-accent inset-shadow-button hover:bg-accent/90",
        "transition-[scale,background-color] duration-200 active:scale-[0.98] disabled:cursor-wait",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "motion-reduce:transition-none",
        className,
      )}
    >
      <BlobPlus
        onAccent={!glass}
        className={cn(
          "group-hover:rotate-90",
          size === "sm" && "size-9",
          loading && "animate-pulse motion-reduce:animate-none",
        )}
      />
      <span
        className={cn(
          "flex-1 text-left font-display font-semibold tracking-tight",
          size === "sm" ? "text-base" : "text-lg",
        )}
      >
        {label}
      </span>
      <ArrowRightIcon
        aria-hidden
        className="size-4.5 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
      />
    </button>
  );
}
