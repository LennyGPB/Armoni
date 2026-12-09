import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const entityVariants = cva("relative isolate shrink-0", {
  variants: {
    size: {
      sm: "size-10",
      md: "size-20",
      lg: "size-32",
      xl: "size-48",
    },
  },
  defaultVariants: { size: "md" },
});

export type FluidEntityProps = VariantProps<typeof entityVariants> & {
  /** Ondes concentriques (ex. pendant l'écoute vocale). */
  listening?: boolean;
  /** Entité mise en avant (accueil, génération) : ondulation marquée et flottement. */
  lively?: boolean;
  /**
   * Richesse gagnée avec le niveau (0 à 3) : cœur liquide, second reflet, flottement,
   * puis une membrane qui ondule à contre-temps. Toujours mat, sans halo.
   */
  tier?: 0 | 1 | 2 | 3;
  className?: string;
  /** Posé au centre, au-dessus de la matière (ex. un pictogramme en relief). Flotte avec elle. */
  children?: React.ReactNode;
};

/**
 * L'entité FLUID : une bulle organique en dégradé mat (nacre → vert sauge → vert profond)
 * qui ondule lentement. `rounded-blob` donne la forme même si l'animation est coupée.
 * Purement décorative : le contexte (titre, bouton) porte le sens.
 */
export function FluidEntity({
  size,
  listening = false,
  lively = false,
  tier = 0,
  className,
  children,
}: FluidEntityProps) {
  return (
    <div
      aria-hidden
      className={cn(
        entityVariants({ size }),
        (lively || tier >= 2) && "animate-float motion-reduce:animate-none",
        className,
      )}
    >
      {listening ? (
        <>
          <span className="absolute inset-0 animate-ripple rounded-blob border border-fg/15 motion-reduce:animate-none" />
          <span className="absolute inset-0 animate-ripple rounded-blob border border-fg/15 [animation-delay:1.5s] motion-reduce:animate-none" />
        </>
      ) : null}
      {tier >= 3 ? (
        <span className="absolute -inset-[6%] animate-morph rounded-blob border border-entity-tint/40 [animation-delay:-5s] [animation-direction:reverse] motion-reduce:animate-none" />
      ) : null}
      <div
        className={cn(
          "absolute inset-0 rounded-blob bg-linear-145 from-entity-pearl via-entity-tint to-entity-deep inset-shadow-relief motion-reduce:animate-none",
          lively ? "animate-morph-lively" : "animate-morph",
        )}
      >
        {tier >= 1 ? (
          <span className="absolute inset-[20%] animate-blob rounded-blob bg-entity-tint/55 blur-sm [animation-delay:-2.5s] [animation-direction:reverse] motion-reduce:animate-none" />
        ) : null}
        {tier >= 2 ? (
          <span className="absolute inset-0 rounded-[inherit] bg-radial-[at_72%_80%] from-entity-pearl/45 via-transparent via-40% to-transparent" />
        ) : null}
        {/* Reflet doux, interne, qui suit la forme. */}
        <div className="absolute inset-0 rounded-[inherit] bg-radial-[at_32%_26%] from-entity-highlight via-transparent via-45% to-transparent" />
      </div>
      {children ? <div className="absolute inset-0 grid place-items-center">{children}</div> : null}
    </div>
  );
}
