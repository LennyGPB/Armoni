"use client";

import { useId, useLayoutEffect, useState, type RefObject } from "react";

import { cn } from "@/lib/utils";

/** Boîte d'une cellule, relative au conteneur (qui doit être `relative`). */
export type CellBox = { x: number; y: number; w: number; h: number };

export type CellLayout = { width: number; height: number; cells: CellBox[] };

/**
 * Mesure la position des cellules dans leur conteneur (et suit les redimensionnements).
 * Le conteneur doit être le `offsetParent` des cellules (classe `relative`).
 */
export function useCellLayout(
  containerRef: RefObject<HTMLElement | null>,
  cellRefs: RefObject<(HTMLElement | null)[]>,
): CellLayout | null {
  const [layout, setLayout] = useState<CellLayout | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const cells = cellRefs.current.flatMap((cell) =>
        cell
          ? [{ x: cell.offsetLeft, y: cell.offsetTop, w: cell.offsetWidth, h: cell.offsetHeight }]
          : [],
      );
      setLayout({ width: container.scrollWidth, height: container.scrollHeight, cells });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, cellRefs]);

  return layout;
}

/** Paires de cellules voisines : même ligne côte à côte, ou même colonne l'une sous l'autre. */
export function neighbourLinks(cells: CellBox[]): [number, number][] {
  const close = (a: number, b: number) => Math.abs(a - b) < 6;
  const links: [number, number][] = [];
  cells.forEach((a, i) => {
    let right = -1;
    let below = -1;
    cells.forEach((b, j) => {
      if (j === i) return;
      if (close(a.y, b.y) && b.x > a.x && (right === -1 || b.x < cells[right].x)) right = j;
      if (close(a.x, b.x) && b.y > a.y && (below === -1 || b.y < cells[below].y)) below = j;
    });
    if (right !== -1) links.push([i, right]);
    if (below !== -1) links.push([i, below]);
  });
  return links;
}

/**
 * Fils liquides entre cellules : un fil (côte à côte) ou deux (empilées) par lien, une goutte à chaque attache,
 * une goutte qui respire au milieu, fusionnés par un filtre « gooey ».
 * Les liens actifs sont pleins, les autres estompés (opacité appliquée APRÈS le filtre :
 * un trait semi-transparent serait effacé par le seuil alpha de l'effet liquide).
 * À placer en premier enfant d'un conteneur `relative isolate`.
 */
export function CellThreads({
  layout,
  links,
  isActive,
  colorClass = "text-accent",
}: {
  /** Couleur des fils (classe `text-*`) : accent par défaut, couleur du module sinon. */
  colorClass?: string;
  layout: CellLayout | null;
  links: [number, number][];
  isActive: (link: [number, number]) => boolean;
}) {
  const filterId = `cell-goo${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!layout) return null;

  return (
    <svg
      aria-hidden
      width={layout.width}
      height={layout.height}
      className="pointer-events-none absolute top-0 left-0 -z-10 overflow-visible"
    >
      <defs>
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
      {[true, false].map((activeLayer) => (
        <g
          key={String(activeLayer)}
          filter={`url(#${filterId})`}
          className={cn(colorClass, !activeLayer && "opacity-35")}
        >
          {links.map((link) => {
            if (isActive(link) !== activeLayer) return null;
            const a = layout.cells[link[0]];
            const b = layout.cells[link[1]];
            if (!a || !b) return null;
            const horizontal = Math.abs(a.y - b.y) < 6;
            return (
              <g key={link.join("-")}>
                {/* Un seul brin entre cartes côte à côte (un second, sur un écart court, se morcelle en
                    points avec l'effet liquide) ; deux brins entre blocs empilés. */}
                {(horizontal ? [0.5] : [0.3, 0.7]).map((ratio, strand) => {
                  // Courbure douce : plus marquée sur les longs fils horizontaux, quasi droite à la verticale.
                  const bend = (strand === 0 ? -1 : 1) * (horizontal ? 9 : 4);
                  const r = strand === 0 ? 8 : 6;
                  // Points d'attache enfoncés sous les cartes : leur goutte est entièrement cachée
                  // par le fond opaque, seul le fil (et son évasement liquide) dépasse.
                  const inset = r + 1;
                  const [x1, y1, x2, y2] = horizontal
                    ? [a.x + a.w - inset, a.y + a.h * ratio, b.x + inset, a.y + a.h * ratio]
                    : [a.x + a.w * ratio, a.y + a.h - inset, a.x + a.w * ratio, b.y + inset];
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2;
                  const d = horizontal
                    ? `M${x1} ${y1}C${mx} ${y1 + bend} ${mx} ${y2 - bend} ${x2} ${y2}`
                    : `M${x1} ${y1}C${x1 + bend} ${my} ${x2 - bend} ${my} ${x2} ${y2}`;
                  return (
                    <g key={strand}>
                      <path
                        d={d}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={strand === 0 ? 5 : 4.5}
                        strokeLinecap="round"
                      />
                      <circle cx={x1} cy={y1} r={r} fill="currentColor" />
                      <circle cx={x2} cy={y2} r={r} fill="currentColor" />
                      {strand === 0 ? (
                        <circle
                          cx={mx}
                          cy={my}
                          r={6}
                          fill="currentColor"
                          className="origin-center animate-droplet [transform-box:fill-box] motion-reduce:animate-none"
                        />
                      ) : null}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
