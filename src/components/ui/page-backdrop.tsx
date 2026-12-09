import { cn } from "@/lib/utils";

/**
 * Fond de page : dégradé vert discret qui monte du bas de l'écran.
 * Le calque couvre tout l'écran (rien n'est coupé à mi-hauteur) ; le vert reste en bas.
 * `tall` : voile plus haut et plus présent (accueil de l'onboarding uniquement).
 */
export function PageBackdrop({ tall = false }: { tall?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 bg-linear-to-t to-transparent",
          tall
            ? "h-[75dvh] from-accent/24 via-accent/7 via-40%"
            : "h-[35dvh] from-accent/18 via-accent/6 via-40%",
        )}
      />
      {tall ? null : (
        <>
          <div className="absolute -bottom-60 -left-24 size-[20rem] rounded-full bg-entity-tint/18 blur-3xl" />
          <div className="absolute -right-32 -bottom-56 size-[18rem] rounded-full bg-entity-deep/18 blur-3xl" />
        </>
      )}
    </div>
  );
}
