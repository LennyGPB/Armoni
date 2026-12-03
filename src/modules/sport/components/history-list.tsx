"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { TrashIcon } from "@/components/ui/icons";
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

/** Historique des séances (supprimables : notées par erreur). */
export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  const t = useTranslations("sport.history");
  const format = useFormatter();
  const router = useRouter();
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [, start] = useTransition();

  const visible = entries.filter((entry) => !removed.has(entry.id));
  if (visible.length === 0) return <p className="text-sm text-muted">{t("empty")}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {visible.map((entry) => (
        <li
          key={entry.id}
          className="flex items-center gap-4 rounded-4xl bg-surface p-4 pl-5 inset-shadow-glass"
        >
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
  );
}
