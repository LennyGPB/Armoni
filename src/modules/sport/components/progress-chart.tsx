"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";

type Point = { day: string; value: number };

const W = 280;
const H = 96;
const PAD = { top: 12, right: 12, bottom: 18, left: 12 };

/**
 * Petit graphique de progrès (une série, une couleur : celle du Sport) : ligne de 2 px, points de
 * 8 px, dernière valeur étiquetée, ligne de base discrète, infobulle au survol et au clavier.
 */
export function ProgressChart({
  title,
  points,
  format: formatValue,
}: {
  title: string;
  points: Point[];
  /** Valeur → texte affiché (« 45 kg »). */
  format: "kg" | "reps" | "s" | "km";
}) {
  const t = useTranslations("sport.progress");
  const format = useFormatter();
  const uid = useId();
  const [active, setActive] = useState<number | null>(null);

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) =>
    PAD.left + (i * (W - PAD.left - PAD.right)) / Math.max(1, points.length - 1);
  const y = (v: number) => PAD.top + (1 - (v - min) / span) * (H - PAD.top - PAD.bottom);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`)
    .join(" ");
  const label = (v: number) =>
    t(`unit.${formatValue}`, { value: Number.isInteger(v) ? v : v.toFixed(1) });
  const date = (day: string) =>
    format.dateTime(new Date(`${day}T12:00:00`), { day: "numeric", month: "short" });
  const last = points.length - 1;
  const shown = active ?? last;

  return (
    <figure className="flex flex-col gap-2 rounded-3xl bg-surface p-4 inset-shadow-glass">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="truncate text-sm font-semibold">{title}</span>
        <span className="text-sm text-soft tabular-nums" aria-live="polite">
          {t("tooltip", { date: date(points[shown].day), value: label(points[shown].value) })}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-24 w-full overflow-visible text-module-sport"
        role="img"
        aria-labelledby={`${uid}-desc`}
        onMouseLeave={() => setActive(null)}
      >
        <desc id={`${uid}-desc`}>
          {t("chartLabel", { name: title })} :{" "}
          {points.map((p) => `${date(p.day)} ${label(p.value)}`).join(", ")}
        </desc>
        {/* Ligne de base, discrète. */}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={H - PAD.bottom + 4}
          y2={H - PAD.bottom + 4}
          className="stroke-fg/10"
          strokeWidth={1}
        />
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {active !== null ? (
          <line
            x1={x(active)}
            x2={x(active)}
            y1={PAD.top - 4}
            y2={H - PAD.bottom + 4}
            className="stroke-fg/20"
            strokeWidth={1}
          />
        ) : null}
        {points.map((p, i) => (
          <g key={`${p.day}-${i}`}>
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={i === shown ? 5 : 4}
              className="fill-module-sport stroke-surface"
              strokeWidth={2}
            />
            {/* Zone de survol plus large que le point. */}
            <rect
              x={x(i) - (W - PAD.left - PAD.right) / Math.max(2, points.length) / 2}
              y={0}
              width={(W - PAD.left - PAD.right) / Math.max(2, points.length)}
              height={H}
              fill="transparent"
              tabIndex={0}
              aria-label={`${date(p.day)} : ${label(p.value)}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="outline-none"
            />
          </g>
        ))}
        <text x={x(last)} y={H - 2} textAnchor="end" className="fill-muted text-[10px]">
          {date(points[last].day)}
        </text>
        <text x={PAD.left} y={H - 2} className="fill-muted text-[10px]">
          {date(points[0].day)}
        </text>
      </svg>
    </figure>
  );
}
