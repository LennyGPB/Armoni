import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Verre posé sur une image : texte blanc, fond translucide flouté (mêmes valeurs dans les deux thèmes). */
export const MEDIA_GLASS =
  "border border-on-media/20 bg-on-media/15 text-on-media backdrop-blur-md backdrop-saturate-150";

/** Petite pastille en verre sur une image (catégorie, statut, page…). */
export function MediaPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium",
        MEDIA_GLASS,
        className,
      )}
    >
      {children}
    </span>
  );
}
