"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { HistoryIcon, TrashIcon } from "@/components/ui/icons";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { cn } from "@/lib/utils";

import { deleteWorkoutAction } from "../actions";

export type HistoryEntry = {
  id: string;
  date: string;
  title: string;
  durationMin: number | null;
  distanceKm: number | null;
  sets: number;
  kind: "PLANNED" | "FREE";
};

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** Regroupe les séances par mois (`YYYY-MM`), dans l'ordre reçu. */
function byMonth(entries: HistoryEntry[]): { month: string; entries: HistoryEntry[] }[] {
  const groups: { month: string; entries: HistoryEntry[] }[] = [];
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) last.entries.push(entry);
    else groups.push({ month, entries: [entry] });
  }
  return groups;
}

/**
 * Historique des séances (supprimables : notées par erreur) : un bloc par mois, reliés par un
 * col liquide.
 */
export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  const t = useTranslations("sport.history");
  const format = useFormatter();
  const router = useRouter();
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [, start] = useTransition();

  const visible = entries.filter((entry) => !removed.has(entry.id));
  if (visible.length === 0)
    return (
      <p className="rounded-4xl border border-module-sport/30 px-5 py-4 text-sm text-muted">
        {t("empty")}
      </p>
    );
  return (
    <div className="flex flex-col">
      <LinkedBlocks>
        {byMonth(visible).map((group) => (
          <ToneBlock
            key={group.month}
            tone="sport"
            icon={HistoryIcon}
            title={capitalize(
              format.dateTime(new Date(`${group.month}-15T12:00:00`), {
                month: "long",
                year: "numeric",
              }),
            )}
          >
            <ul className="flex flex-col divide-y divide-border">
              {group.entries.map((entry) => (
                <li key={entry.id} className="flex items-center gap-4 py-2.5">
                  <span
                    aria-hidden
                    className={cn(
                      "size-3 shrink-0 rotate-45 rounded-drop",
                      entry.kind === "PLANNED" ? "bg-module-sport" : "bg-module-sport/45",
                    )}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="truncate font-medium">{entry.title}</p>
                    <p className="text-xs text-muted first-letter:uppercase">
                      {[
                        format.dateTime(new Date(`${entry.date}T12:00:00`), {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        }),
                        entry.kind === "PLANNED" ? t("planned") : t("free"),
                        entry.durationMin ? t("minutes", { count: entry.durationMin }) : null,
                        entry.distanceKm ? t("km", { value: entry.distanceKm }) : null,
                        entry.sets ? t("sets", { count: entry.sets }) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("delete")}
                    onClick={() => {
                      setRemoved((current) => new Set(current).add(entry.id));
                      start(async () => {
                        await deleteWorkoutAction(entry.id);
                        router.refresh();
                      });
                    }}
                  >
                    <TrashIcon />
                  </Button>
                </li>
              ))}
            </ul>
          </ToneBlock>
        ))}
      </LinkedBlocks>
    </div>
  );
}
