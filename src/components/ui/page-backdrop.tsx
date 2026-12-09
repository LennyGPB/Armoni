/**
 * Fond de page : voile vert qui monte du bas de l'écran, sur toute la largeur.
 * Fondu progressif (plusieurs paliers) pour qu'aucune limite ne se voie.
 */
export function PageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-[75dvh] bg-linear-to-t from-accent/24 via-accent/7 via-40% to-transparent" />
    </div>
  );
}
