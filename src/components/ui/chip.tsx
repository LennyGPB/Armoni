import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const chipVariants = cva(
  "inline-flex h-7 items-center gap-1.5 rounded-bubble-sm px-3 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "border border-border bg-surface text-soft",
        accent: "bg-accent/12 text-accent",
        read: "bg-module-read/12 text-module-read",
        food: "bg-module-food/12 text-module-food",
        trip: "bg-module-trip/12 text-module-trip",
        sport: "bg-module-sport/12 text-module-sport",
        routine: "bg-module-routine/12 text-module-routine",
        budget: "bg-module-budget/12 text-module-budget",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

export type ChipTone = NonNullable<VariantProps<typeof chipVariants>["tone"]>;
export type ChipProps = ComponentProps<"span"> & VariantProps<typeof chipVariants>;

export function Chip({ className, tone, ...props }: ChipProps) {
  return <span className={cn(chipVariants({ tone }), className)} {...props} />;
}
