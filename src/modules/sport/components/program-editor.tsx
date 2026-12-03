"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { BareInput } from "@/components/ui/bare-input";
import { BareTextarea } from "@/components/ui/bare-textarea";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { CheckIcon, SparkIcon } from "@/components/ui/icons";
import { weekdayShort } from "@/modules/routines/format";

import { generatePlanAction, updateSportSettings } from "../actions";

/** Modifier le programme en langage naturel, ou le régénérer. */
export function ProgramChange() {
  const t = useTranslations("sport.program");
  const router = useRouter();
  const uid = useId();
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  function run(instruction: string | null) {
    setFailed(false);
    start(async () => {
      const result = await generatePlanAction(instruction);
      if (!result.ok) setFailed(true);
      else setText("");
      router.refresh();
    });
  }

  if (pending)
    return (
      <div
        role="status"
        className="flex items-center gap-5 rounded-4xl bg-surface p-6 inset-shadow-glass"
      >
        <FluidEntity size="md" listening lively className="shrink-0" />
        <p className="font-display text-lg font-semibold tracking-tight text-soft">
          {t("working")}
        </p>
      </div>
    );

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="flex flex-col gap-4 rounded-4xl bg-surface p-5 inset-shadow-glass"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`${uid}-title`} className="font-display text-lg font-semibold tracking-tight">
          {t("change")}
        </h2>
        <p className="text-sm text-muted">{t("changeHint")}</p>
      </div>
      <BareTextarea
        id={`${uid}-change`}
        label={t("change")}
        placeholder={t("changePlaceholder")}
        rows={2}
        maxLength={300}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {failed ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("failed")}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" onClick={() => run(null)}>
          <SparkIcon />
          {t("regenerate")}
        </Button>
        <Button onClick={() => run(text.trim())} disabled={!text.trim()}>
          {t("apply")}
        </Button>
      </div>
    </section>
  );
}

const DURATIONS = [20, 30, 45, 60, 90] as const;

/** Préférences : jours, durée max, zones à ménager (texte libre, jamais un diagnostic). */
export function SportPreferences(props: {
  preferredDays: number[];
  maxMinutes: number | null;
  careAreas: string | null;
}) {
  const t = useTranslations("sport.program");
  const locale = useLocale();
  const uid = useId();
  const [days, setDays] = useState(props.preferredDays.map(String));
  const [max, setMax] = useState(props.maxMinutes ? String(props.maxMinutes) : "none");
  const [care, setCare] = useState(props.careAreas ?? "");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    setSaved(false);
    start(async () => {
      const result = await updateSportSettings({
        preferredDays: days.map(Number),
        maxMinutes: max === "none" ? null : Number(max),
        careAreas: care.trim() || null,
      });
      setSaved(result.ok);
    });
  }

  return (
    <section aria-labelledby={`${uid}-title`} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id={`${uid}-title`} className="font-display text-xl font-semibold tracking-tight">
          {t("prefs")}
        </h2>
        <p className="text-sm text-muted">{t("prefsHint")}</p>
      </div>
      <ChipGroup
        legend={t("days")}
        compact
        multiple
        options={[1, 2, 3, 4, 5, 6, 7].map((day) => ({
          value: String(day),
          label: weekdayShort(day, locale),
        }))}
        value={days}
        onChange={(next) => {
          setDays(next);
          setSaved(false);
        }}
      />
      <ChipGroup
        legend={t("maxMinutes")}
        compact
        options={[
          { value: "none", label: t("noLimit") },
          ...DURATIONS.map((minutes) => ({ value: String(minutes), label: `${minutes} min` })),
        ]}
        value={[max]}
        onChange={(next) => {
          if (next[0]) setMax(next[0]);
          setSaved(false);
        }}
      />
      <div className="flex flex-col gap-2">
        <BareInput
          id={`${uid}-care`}
          label={t("care")}
          placeholder={t("carePlaceholder")}
          value={care}
          maxLength={200}
          onChange={(event) => {
            setCare(event.target.value);
            setSaved(false);
          }}
        />
        <p className="text-xs text-muted">{t("careHint")}</p>
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={save} loading={pending}>
          {t("save")}
        </Button>
        {saved ? (
          <span role="status" className="flex items-center gap-1.5 text-sm text-accent">
            <CheckIcon className="size-4" />
            {t("saved")}
          </span>
        ) : null}
      </div>
    </section>
  );
}
