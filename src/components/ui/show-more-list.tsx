"use client";

import { Children, useState, type ReactNode } from "react";

import { SECTION_ACTION } from "@/components/ui/section-header";
import { cn } from "@/lib/utils";

/** Liste courte : les `visible` premiers éléments, puis un bouton pour déplier le reste. */
export function ShowMoreList({
  children,
  visible = 5,
  moreLabel,
  lessLabel,
  className,
}: {
  children: ReactNode;
  visible?: number;
  moreLabel: string;
  lessLabel: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const items = Children.toArray(children);
  const shown = open ? items : items.slice(0, visible);
  return (
    <>
      <ul className={className}>{shown}</ul>
      {items.length > visible ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className={cn(SECTION_ACTION, "self-start py-2")}
        >
          {open ? lessLabel : moreLabel}
        </button>
      ) : null}
    </>
  );
}
