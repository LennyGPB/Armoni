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

const BLOB_TONES = {
  /** Entité FLUID : dégradé nacre → sauge → vert profond. */
  entity:
    "bg-linear-145 from-entity-pearl via-entity-tint to-entity-deep inset-shadow-relief text-on-entity",
  strong: "bg-accent/25 text-accent",
  soft: "bg-accent/10 text-accent",
} as const;

const BLOB_DELAYS = ["", "[animation-delay:-2.5s]", "[animation-delay:-5s]"];

/** Chiffre posé dans un blob vivant, libellé dessous (résumés en tête de page). */
export function BlobStat({
  value,
  label,
  tone = "soft",
  index = 0,
}: {
  value: ReactNode;
  label: string;
  tone?: keyof typeof BLOB_TONES;
  /** Position dans la rangée : décale l'ondulation pour que les blobs ne bougent pas ensemble. */
  index?: number;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="relative grid size-16 place-items-center">
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 animate-blob rounded-blob motion-reduce:animate-none",
            BLOB_TONES[tone],
            BLOB_DELAYS[index % BLOB_DELAYS.length],
          )}
        />
        <span
          className={cn(
            "relative font-display text-2xl font-semibold tabular-nums",
            tone === "entity" ? "text-on-entity" : "text-fg",
          )}
        >
          {value}
        </span>
      </span>
      <span className="text-xs font-medium text-soft">{label}</span>
    </div>
  );
}
