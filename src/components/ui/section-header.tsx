import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Titre de section + action discrète à droite (« Voir tout », « Nouvelles recos »…). */
export function SectionHeader({
  id,
  title,
  action,
  className,
}: {
  id?: string;
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <h2 id={id} className="font-display text-xl font-semibold tracking-tight">
        {title}
      </h2>
      {action}
    </div>
  );
}

/** Style d'une action de section : texte discret, sans fond. */
export const SECTION_ACTION =
  "inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-muted transition-colors outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 [&_svg]:size-4 motion-reduce:transition-none";
