import { cn } from "@/lib/utils";

import { PlusIcon } from "./icons";

/**
 * « + » dans une goutte d'accent pleine qui ondule ; le parent ajoute la rotation au survol
 * (ex. `group-hover:rotate-90`). Décoratif : le libellé est porté par le bouton parent.
 */
export function BlobPlus({
  onAccent = false,
  className,
}: {
  /** Posé sur un fond d'accent : goutte claire translucide au lieu de la goutte pleine. */
  onAccent?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-11 shrink-0 place-items-center text-on-accent transition-transform duration-300 motion-reduce:transition-none",
        className,
      )}
    >
      <span
        className={cn(
          "absolute inset-0 animate-blob rounded-blob [animation-delay:-3s] motion-reduce:animate-none",
          onAccent ? "bg-on-accent/18" : "bg-accent inset-shadow-button",
        )}
      />
      <PlusIcon className="relative size-5" />
    </span>
  );
}
