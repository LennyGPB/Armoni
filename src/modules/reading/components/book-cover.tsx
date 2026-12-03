import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Couverture en haute définition : Google Books renvoie une vignette de 128 px de large,
 * `fife=w600` demande la même image en 600 px ; Open Library : taille L au lieu de M.
 */
export function largeCover(src: string | null): string | null {
  if (!src) return null;
  if (/^https:\/\/books\.google\.com\/books\/content/.test(src)) {
    return src.includes("fife=") ? src : `${src}&fife=w600`;
  }
  return src.replace(/-M\.jpg$/, "-L.jpg");
}

/**
 * Couverture de livre (`next/image`). Sans image : aplat aux couleurs de la Lecture avec le titre.
 */
export function BookCover({
  src,
  title,
  sizes,
  priority,
  className,
}: {
  src: string | null;
  title: string;
  /** Largeur rendue (attribut `sizes` de next/image). */
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[2/3] shrink-0 overflow-hidden rounded-xl",
        src ? "bg-surface" : "bg-linear-160 from-module-read/30 to-module-read/60",
        className,
      )}
    >
      {src ? (
        <Image
          src={largeCover(src) ?? src}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <span className="absolute inset-0 flex items-end p-2.5">
          <span className="line-clamp-4 font-display text-xs leading-tight font-semibold text-fg">
            {title}
          </span>
        </span>
      )}
      {/* Liseré intérieur : la couverture se détache du fond sans contour visible. */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-[inherit] ring-1 ring-fg/10 ring-inset"
      />
    </div>
  );
}

/**
 * Fond d'ambiance : la couverture très floutée et saturée remplit le bloc (les basses
 * définitions ne se voient pas). Sans couverture : dégradé aux couleurs de la Lecture.
 * À placer dans un conteneur `relative isolate overflow-hidden`.
 */
export function AmbientCover({ src, className }: { src: string | null; className?: string }) {
  return (
    <div aria-hidden className={cn("absolute inset-0 -z-10 overflow-hidden", className)}>
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="200px"
          className="scale-150 object-cover blur-2xl saturate-150"
        />
      ) : (
        <div className="absolute inset-0 bg-linear-150 from-module-read via-module-read/70 to-scrim/80" />
      )}
    </div>
  );
}
