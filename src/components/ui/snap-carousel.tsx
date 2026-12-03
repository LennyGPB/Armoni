"use client";

import { Children, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Rangée horizontale à défilement aimanté, qui déborde jusqu'aux bords de l'écran.
 * `dots` : petits points de position sous la rangée (décoratifs : chaque élément reste
 * atteignable au clavier et au défilement).
 */
export function SnapCarousel({
  label,
  children,
  itemClassName,
  dots = false,
  className,
}: {
  label: string;
  children: ReactNode;
  itemClassName?: string;
  dots?: boolean;
  className?: string;
}) {
  const items = Children.toArray(children);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  function onScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    let closest = 0;
    let distance = Infinity;
    Array.from(scroller.children).forEach((child, index) => {
      if (!(child instanceof HTMLElement)) return;
      const d = Math.abs(child.offsetLeft + child.offsetWidth / 2 - center);
      if (d < distance) {
        distance = d;
        closest = index;
      }
    });
    setCurrent(closest);
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <ul
        ref={scrollerRef}
        aria-label={label}
        onScroll={dots ? onScroll : undefined}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-4 overflow-x-auto px-5 md:-mx-8 md:scroll-px-8 md:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <li key={index} className={cn("shrink-0 snap-start", itemClassName)}>
            {item}
          </li>
        ))}
      </ul>
      {dots && items.length > 1 ? (
        <div aria-hidden className="flex justify-center gap-1.5">
          {items.map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none",
                index === current ? "w-5 bg-module-read" : "w-1.5 bg-fg/20",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
