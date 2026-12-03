import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const cardVariants = cva("border border-border text-fg", {
  variants: {
    variant: {
      surface: "bg-surface",
      outline: "bg-transparent",
    },
    size: {
      sm: "rounded-bubble-sm p-4",
      md: "rounded-bubble p-6",
      lg: "rounded-bubble p-8",
    },
  },
  defaultVariants: {
    variant: "surface",
    size: "md",
  },
});

export type CardProps = ComponentProps<"div"> & VariantProps<typeof cardVariants>;

export function Card({ className, variant, size, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant, size }), className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2 className={cn("font-display text-lg font-semibold tracking-tight", className)} {...props} />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-sm text-soft", className)} {...props} />;
}
