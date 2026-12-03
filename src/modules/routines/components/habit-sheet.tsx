"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import { BareInput } from "@/components/ui/bare-input";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { Sheet } from "@/components/ui/sheet";

import { createHabit, updateHabit } from "../actions";
import { weekdayShort } from "../format";
import type { HabitInput } from "../service";
import {
  DURATIONS,
  HABIT_FREQUENCIES,
  HABIT_MOMENTS,
  WEEKDAYS,
  type HabitFrequencyKey,
  type HabitMomentKey,
} from "../types";

const NONE = "none";

const EMPTY: HabitInput = {
  name: "",
  frequency: "DAILY",
  timesPerWeek: 3,
  weekdays: [1, 3, 5],
  moment: null,
  targetMinutes: null,
  aspiration: null,
};

/** Création ou édition d'une habitude, dans un panneau qui monte du bas. */
export function HabitSheet({
  open,
  onClose,
  habitId,
  initial,
  aspirations,
}: {
  open: boolean;
  onClose: () => void;
  /** Absent : création. */
  habitId?: string;
  initial?: HabitInput;
  aspirations: string[];
}) {
  const t = useTranslations("routines");
  const locale = useLocale();
  const router = useRouter();
  const uid = useId();
  const [form, setForm] = useState<HabitInput>(initial ?? EMPTY);
  const [error, setError] = useState(false);
  const [saving, start] = useTransition();

  function set<K extends keyof HabitInput>(key: K, value: HabitInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function save() {
    setError(false);
    start(async () => {
      const result = habitId ? await updateHabit(habitId, form) : await createHabit(form);
      if (!result.ok) {
        setError(true);
        return;
      }
      if (!habitId) setForm(EMPTY);
      onClose();
      router.refresh();
    });
  }

  const valid =
    form.name.trim().length > 0 && (form.frequency !== "WEEKDAYS" || form.weekdays.length > 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={habitId ? t("sheet.editTitle") : t("sheet.createTitle")}
      busy={saving}
      tall
      footer={
        habitId ? (
          <Button size="lg" onClick={save} loading={saving} disabled={!valid}>
            {t("sheet.update")}
          </Button>
        ) : (
          <AddActionButton label={t("sheet.save")} onClick={save} loading={saving} />
        )
      }
    >
      <div className="flex flex-col gap-7">
        <BareInput
          id={`${uid}-name`}
          label={t("sheet.name")}
          placeholder={t("sheet.namePlaceholder")}
          value={form.name}
          maxLength={80}
          autoFocus={!habitId}
          onChange={(event) => set("name", event.target.value)}
        />

        <ChipGroup
          legend={t("sheet.frequency")}
          compact
          options={HABIT_FREQUENCIES.map((value) => ({
            value,
            label: t(`frequencyOptions.${value}`),
          }))}
          value={[form.frequency]}
          onChange={(next) => {
            const picked = HABIT_FREQUENCIES.find((value) => value === next[0]);
            if (picked) set("frequency", picked as HabitFrequencyKey);
          }}
        />

        {form.frequency === "WEEKLY" ? (
          <ChipGroup
            legend={t("sheet.times")}
            compact
            options={[1, 2, 3, 4, 5, 6].map((count) => ({
              value: String(count),
              label: t("timesOption", { count }),
            }))}
            value={[String(form.timesPerWeek ?? 3)]}
            onChange={(next) => {
              if (next[0]) set("timesPerWeek", Number(next[0]));
            }}
          />
        ) : null}

        {form.frequency === "WEEKDAYS" ? (
          <ChipGroup
            legend={t("sheet.days")}
            compact
            multiple
            options={WEEKDAYS.map((day) => ({
              value: String(day),
              label: weekdayShort(day, locale),
            }))}
            value={form.weekdays.map(String)}
            onChange={(next) => set("weekdays", next.map(Number).sort())}
          />
        ) : null}

        <ChipGroup
          legend={t("sheet.moment")}
          compact
          options={[
            { value: NONE, label: t("moments.ANYTIME") },
            ...HABIT_MOMENTS.map((value) => ({ value, label: t(`moments.${value}`) })),
          ]}
          value={[form.moment ?? NONE]}
          onChange={(next) => {
            const picked = HABIT_MOMENTS.find((value) => value === next[0]);
            if (next[0]) set("moment", (picked as HabitMomentKey | undefined) ?? null);
          }}
        />

        <ChipGroup
          legend={t("sheet.duration")}
          compact
          options={[
            { value: NONE, label: t("sheet.none") },
            ...DURATIONS.map((minutes) => ({
              value: String(minutes),
              label: t("minutes", { count: minutes }),
            })),
          ]}
          value={[form.targetMinutes ? String(form.targetMinutes) : NONE]}
          onChange={(next) => {
            if (next[0]) set("targetMinutes", next[0] === NONE ? null : Number(next[0]));
          }}
        />

        {aspirations.length > 0 ? (
          <ChipGroup
            legend={t("sheet.aspiration")}
            compact
            options={[
              { value: NONE, label: t("sheet.none") },
              ...aspirations.map((aspiration) => ({ value: aspiration, label: aspiration })),
            ]}
            value={[form.aspiration ?? NONE]}
            onChange={(next) => {
              if (next[0]) set("aspiration", next[0] === NONE ? null : next[0]);
            }}
          />
        ) : null}

        {error ? (
          <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
            {t("sheet.error")}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

/** Bouton « Nouvelle habitude » (le + en goutte habituel) qui ouvre la fiche de création. */
export function NewHabitButton({ aspirations }: { aspirations: string[] }) {
  const t = useTranslations("routines");
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Fixé au-dessus de la barre de navigation, en verre dépoli vert. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-5 md:bottom-8">
        <AddActionButton
          label={t("new")}
          onClick={() => setOpen(true)}
          glass
          size="sm"
          className="pointer-events-auto shadow-xl"
        />
      </div>
      <HabitSheet open={open} onClose={() => setOpen(false)} aspirations={aspirations} />
    </>
  );
}
