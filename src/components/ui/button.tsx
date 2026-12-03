import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Bouton FLUID. Tout ce qui se clique est en pilule (les conteneurs gardent la forme bulle).
 * Micro-interactions : léger enfoncement à l'appui, flèche qui avance au survol (`group/button`),
 * points animés pendant un chargement.
 */
export const buttonVariants = cva(
  [
    "group/button relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none",
    "transition-[background-color,border-color,color,opacity,scale] duration-200 ease-out active:scale-[0.97]",
    "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress aria-busy:opacity-100",
    "motion-reduce:transition-none motion-reduce:active:scale-100",
    "[&_svg]:size-5 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary: "bg-accent text-on-accent inset-shadow-button hover:bg-accent/88",
        secondary: "border border-border bg-surface text-fg hover:border-fg/25 hover:bg-fg/[0.03]",
        ghost: "text-soft hover:bg-fg/6 hover:text-fg",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-5 text-[0.9375rem]",
        lg: "h-14 px-7 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Affiche des points animés à la place du contenu (la largeur ne bouge pas). */
    loading?: boolean;
  };

/** Pour un bouton icône seule, `aria-label` est obligatoire. */
export function Button({
  className,
  variant,
  size,
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? (
        <>
          <span className="invisible inline-flex items-center gap-2">{children}</span>
          <LoadingDots />
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function LoadingDots({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("absolute inset-0 flex items-center justify-center gap-1", className)}
    >
      {["[animation-delay:0ms]", "[animation-delay:150ms]", "[animation-delay:300ms]"].map(
        (delay) => (
          <span
            key={delay}
            className={cn(
              "size-1.5 animate-dot rounded-full bg-current motion-reduce:animate-none",
              delay,
            )}
          />
        ),
      )}
    </span>
  );
}
