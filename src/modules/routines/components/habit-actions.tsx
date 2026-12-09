"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { setHabitStatus, toggleHabitCheck } from "../actions";
import type { HabitInput } from "../service";
import type { HabitStatusKey } from "../types";
import { HabitSheet } from "./habit-sheet";

/** Modifier, mettre en pause / reprendre, archiver (fiche d'une habitude). */
export function HabitActions({
  habitId,
  status,
  initial,
  aspirations,
}: {
  habitId: string;
  status: HabitStatusKey;
  initial: HabitInput;
  aspirations: string[];
}) {
  const t = useTranslations("routines.detail");
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();

  function run(next: HabitStatusKey) {
    start(async () => {
      await setHabitStatus(habitId, next);
      if (next === "ARCHIVED") router.push("/routines");
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => setEditing(true)}>
        {t("edit")}
      </Button>
      {status === "PAUSED" ? (
        <Button variant="secondary" loading={pending} onClick={() => run("ACTIVE")}>
          {t("resume")}
        </Button>
      ) : status === "ACTIVE" ? (
        <Button variant="secondary" loading={pending} onClick={() => run("PAUSED")}>
          {t("pause")}
        </Button>
      ) : null}
      {status !== "ARCHIVED" ? (
        <Button variant="ghost" disabled={pending} onClick={() => run("ARCHIVED")}>
          {t("archive")}
        </Button>
      ) : null}
      <HabitSheet
        open={editing}
        onClose={() => setEditing(false)}
        habitId={habitId}
        initial={initial}
        aspirations={aspirations}
      />
    </div>
  );
}

/** Historique des coches, chacune annulable (coche faite par erreur). */
export function CheckHistory({
  habitId,
  checks,
}: {
  habitId: string;
  checks: { day: string; source: "TAP" | "DUMP" | "CHECKIN" }[];
}) {
  const t = useTranslations("routines.detail");
  const format = useFormatter();
  const router = useRouter();
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [, start] = useTransition();

  function undo(day: string) {
    setRemoved((current) => new Set(current).add(day));
    start(async () => {
      await toggleHabitCheck({ habitId, done: false, day });
      router.refresh();
    });
  }

  const visible = checks.filter((check) => !removed.has(check.day));
  if (visible.length === 0) return <p className="py-3 text-sm text-muted">{t("noHistory")}</p>;
  // Posé dans un bloc à bordure (fiche d'une habitude) : de simples lignes séparées, sans fond.
  return (
    <ul className="flex flex-col divide-y divide-border">
      {visible.map((check) => (
        <li key={check.day} className="flex items-center gap-3 py-2.5">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rotate-45 rounded-drop bg-module-routine"
          />
          <span className="min-w-0 flex-1 text-sm first-letter:uppercase">
            {format.dateTime(new Date(`${check.day}T12:00:00`), {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </span>
          <span className="text-xs text-muted">{t(`source.${check.source}`)}</span>
          <Button variant="ghost" size="sm" onClick={() => undo(check.day)}>
            {t("undo")}
          </Button>
        </li>
      ))}
    </ul>
  );
}
