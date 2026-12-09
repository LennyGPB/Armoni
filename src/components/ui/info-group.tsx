import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Carte en verre qui regroupe des lignes d'information séparées par un filet. */
export function InfoGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col divide-y divide-border rounded-[1.75rem] border border-border bg-surface/70 inset-shadow-glass backdrop-blur-md",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Ligne d'un `InfoGroup` : libellé à gauche, valeur ou contrôle à droite (ou dessous si `stacked`). */
export function InfoRow({
  label,
  children,
  stacked = false,
  className,
}: {
  label: ReactNode;
  children?: ReactNode;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-4 px-5 py-4",
        stacked ? "flex-col" : "items-center justify-between",
        className,
      )}
    >
      <div className="text-sm text-soft">{label}</div>
      {children}
    </div>
  );
}

/** Petite tuile chiffrée (pages, année, note…). */
export function StatTile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl border border-fg/12 bg-linear-to-br from-fg/12 via-fg/5 to-fg/2 px-4 py-3 inset-shadow-glass backdrop-blur-xl backdrop-saturate-150">
      <span className="font-display text-2xl leading-tight font-semibold tracking-tight tabular-nums">
        {value}
      </span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}
