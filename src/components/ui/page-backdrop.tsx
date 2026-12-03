/**
 * Fond de page : dégradé vert discret qui monte du bas de l'écran (Lecture, accueil).
 * Le calque couvre tout l'écran (rien n'est coupé à mi-hauteur) ; le vert reste en bas.
 */
export function PageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-[35dvh] bg-linear-to-t from-accent/18 via-accent/6 via-40% to-transparent" />
      <div className="absolute -bottom-60 -left-24 size-[20rem] rounded-full bg-entity-tint/18 blur-3xl" />
      <div className="absolute -right-32 -bottom-56 size-[18rem] rounded-full bg-entity-deep/18 blur-3xl" />
    </div>
  );
}
