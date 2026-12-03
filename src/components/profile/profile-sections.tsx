"use client";

import { useMessages, useTranslations } from "next-intl";
import { useState, useSyncExternalStore, useTransition, type ReactNode } from "react";

import { ModuleQuestions } from "@/components/modules/module-questions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { HighlightedText } from "@/components/ui/highlighted-text";
import { CloseIcon, PencilIcon, PlusIcon, SparkIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { lookupMessage } from "@/i18n/lookup";
import {
  addSuggestedHabit,
  deleteHabit,
  regeneratePortrait,
  resolveSuggestion,
  saveModuleSettings,
  toggleModule,
  updateProfileSection,
  updateTimeZone,
  type ProfileActionResult,
} from "@/lib/actions/profile";
import type { ProfileField } from "@/lib/ai/dump/schemas";
import {
  ASPIRATIONS,
  CHRONOTYPES,
  DAILY_TIMES,
  IDENTITIES,
  INTERESTS,
  isKnownOption,
  MAX_STORED_ASPIRATIONS,
  type IdentityStep,
  type Rhythm,
  type ToneKey,
} from "@/lib/profile/options";
import type { ProfileSection } from "@/lib/profile/service";
import { cn } from "@/lib/utils";
import {
  hasQuestions,
  MODULE_LIST,
  type ModuleAnswers,
  type ModuleKey,
  type RoutineHabit,
} from "@/modules/registry";

import {
  AspirationsField,
  IdentityField,
  InterestsField,
  moduleToneText,
  RhythmField,
  ToneField,
} from "./profile-fields";

// ─── Libellés ────────────────────────────────────────────────

function useOptionLabels() {
  const t = useTranslations("profile.options");
  return {
    identity: (v: string) => (isKnownOption(IDENTITIES, v) ? t(`identity.${v}`) : v),
    aspiration: (v: string) => (isKnownOption(ASPIRATIONS, v) ? t(`aspirations.${v}`) : v),
    interest: (v: string) => (isKnownOption(INTERESTS, v) ? t(`interests.${v}`) : v),
    chronotype: (v: string) => (isKnownOption(CHRONOTYPES, v) ? t(`chronotype.${v}`) : v),
    dailyTime: (v: string) => (isKnownOption(DAILY_TIMES, v) ? t(`dailyTime.${v}`) : v),
    tone: (v: ToneKey) => `${t(`tone.${v}.name`)} · ${t(`tone.${v}.description`)}`,
  };
}

// ─── Portrait ────────────────────────────────────────────────

export function PortraitCard({ aiSummary }: { aiSummary: string | null }) {
  const t = useTranslations("profilePage");
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <Card size="lg" className="flex flex-col gap-5">
      <CardTitle>{t("portrait")}</CardTitle>
      <p className={cn("leading-relaxed", aiSummary ? "text-fg" : "text-muted")} aria-live="polite">
        {aiSummary ? <HighlightedText text={aiSummary} /> : t("noPortrait")}
      </p>
      {failed ? (
        <p role="alert" className="text-sm text-danger">
          {t("regenerateError")}
        </p>
      ) : null}
      <Button
        variant="secondary"
        className="self-start"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await regeneratePortrait();
            setFailed(!result.ok);
          })
        }
      >
        <SparkIcon />
        {t("regenerate")}
      </Button>
    </Card>
  );
}

// ─── Sections éditables ──────────────────────────────────────

type SectionValues = {
  identity: IdentityStep;
  aspirations: string[];
  interests: string[];
  rhythm: Rhythm;
  tone: ToneKey;
};

function payload(section: ProfileSection, values: SectionValues): unknown {
  switch (section) {
    case "identity":
      return values.identity;
    case "aspirations":
      return { aspirations: values.aspirations };
    case "interests":
      return { interests: values.interests };
    case "rhythm":
      return { rhythm: values.rhythm };
    case "tone":
      return { tone: values.tone };
  }
}

export function ProfileSections({ initial }: { initial: SectionValues }) {
  const t = useTranslations("profilePage");
  const label = useOptionLabels();
  const [editing, setEditing] = useState<ProfileSection | null>(null);
  const [draft, setDraft] = useState<SectionValues>(initial);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function open(section: ProfileSection) {
    setDraft(initial);
    setError(false);
    setEditing(section);
  }

  function save() {
    if (!editing) return;
    const section = editing;
    startTransition(async () => {
      const result = await updateProfileSection(section, payload(section, draft));
      if (!result.ok) {
        setError(true);
        return;
      }
      setEditing(null);
    });
  }

  const empty = t("empty");
  const join = (values: string[]) => (values.length ? values.join(" · ") : empty);
  const rows: { section: ProfileSection; title: string; content: string }[] = [
    {
      section: "identity",
      title: t("identity"),
      content: join([
        ...initial.identity.identityTags.map(label.identity),
        ...(initial.identity.identity ? [initial.identity.identity] : []),
      ]),
    },
    {
      section: "aspirations",
      title: t("aspirations"),
      content: join(initial.aspirations.map(label.aspiration)),
    },
    {
      section: "interests",
      title: t("interests"),
      content: join(initial.interests.map(label.interest)),
    },
    {
      section: "rhythm",
      title: t("rhythm"),
      content: join(
        [
          initial.rhythm.chronotype ? label.chronotype(initial.rhythm.chronotype) : null,
          initial.rhythm.dailyTime ? label.dailyTime(initial.rhythm.dailyTime) : null,
        ].filter((v): v is string => v !== null),
      ),
    },
    { section: "tone", title: t("tone"), content: label.tone(initial.tone) },
  ];
  const current = rows.find((row) => row.section === editing);

  return (
    <>
      <Card className="flex flex-col divide-y divide-border p-0">
        {rows.map((row) => (
          <div key={row.section} className="flex items-start gap-3 px-6 py-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h3 className="text-sm font-medium text-muted">{row.title}</h3>
              <p className="break-words text-fg">{row.content}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("editSection", { section: row.title })}
              onClick={() => open(row.section)}
            >
              <PencilIcon />
            </Button>
          </div>
        ))}
      </Card>

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={current?.title ?? ""}
        busy={pending}
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setEditing(null)} disabled={pending}>
              {t("cancel")}
            </Button>
            <Button size="lg" onClick={save} loading={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-6">
          {error ? (
            <p
              role="alert"
              className="rounded-bubble-sm bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {t("saveError")}
            </p>
          ) : null}
          {editing === "identity" ? (
            <IdentityField
              value={draft.identity}
              onChange={(identity) => setDraft({ ...draft, identity })}
            />
          ) : null}
          {editing === "aspirations" ? (
            <AspirationsField
              value={draft.aspirations}
              max={MAX_STORED_ASPIRATIONS}
              onChange={(aspirations) => setDraft({ ...draft, aspirations })}
            />
          ) : null}
          {editing === "interests" ? (
            <InterestsField
              value={draft.interests}
              onChange={(interests) => setDraft({ ...draft, interests })}
            />
          ) : null}
          {editing === "rhythm" ? (
            <RhythmField
              value={draft.rhythm}
              onChange={(rhythm) => setDraft({ ...draft, rhythm })}
            />
          ) : null}
          {editing === "tone" ? (
            <ToneField value={draft.tone} onChange={(tone) => setDraft({ ...draft, tone })} />
          ) : null}
        </div>
      </Sheet>
    </>
  );
}

// ─── Modules ─────────────────────────────────────────────────

type ModuleState = { key: ModuleKey; enabled: boolean; answers: ModuleAnswers };

function Switch({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full border border-border bg-surface transition-colors",
        "aria-checked:border-accent aria-checked:bg-accent",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:opacity-50 motion-reduce:transition-none",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0.5 size-5.5 rounded-full bg-fg transition-transform motion-reduce:transition-none",
          checked && "translate-x-5 bg-on-accent",
        )}
      />
    </button>
  );
}

export function ModulesPanel({
  modules,
  habits,
  suggestedHabits,
}: {
  modules: ModuleState[];
  habits: RoutineHabit[];
  suggestedHabits: string[];
}) {
  const t = useTranslations("profilePage");
  const messages = useMessages();
  const [configuring, setConfiguring] = useState<ModuleKey | null>(null);
  const [answers, setAnswers] = useState<ModuleAnswers>({});
  const [error, setError] = useState<"last_module" | "invalid" | null>(null);
  const [pending, startTransition] = useTransition();

  const name = (key: ModuleKey) => lookupMessage(messages, `registry.${key}.name`) ?? key;
  const stateOf = (key: ModuleKey) => modules.find((m) => m.key === key);

  function run(action: () => Promise<ProfileActionResult>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error === "last_module" ? "last_module" : "invalid");
        return;
      }
      after?.();
    });
  }

  function configure(key: ModuleKey) {
    setAnswers(stateOf(key)?.answers ?? {});
    setError(null);
    setConfiguring(key);
  }

  function onToggle(key: ModuleKey, next: boolean) {
    // Première activation d'un module à questions : mini-onboarding d'abord.
    const state = stateOf(key);
    if (next && hasQuestions(key) && !(state && Object.keys(state.answers).length > 0)) {
      configure(key);
      return;
    }
    run(() => toggleModule(key, next));
  }

  return (
    <>
      {error === "last_module" ? (
        <p role="alert" className="text-sm text-danger">
          {t("lastModule")}
        </p>
      ) : null}
      <ul className="grid gap-3 sm:grid-cols-2">
        {MODULE_LIST.map((module) => {
          const state = stateOf(module.key);
          const enabled = state?.enabled ?? false;
          const Icon = module.icon;
          return (
            <li key={module.key}>
              <Card size="sm" className="flex h-full flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Icon className={cn("size-6 shrink-0", moduleToneText(module.tone))} />
                  <span className="flex-1 font-display text-lg font-semibold">
                    {name(module.key)}
                  </span>
                  <Switch
                    checked={enabled}
                    label={t("toggleModule", { name: name(module.key) })}
                    disabled={pending}
                    onChange={(next) => onToggle(module.key, next)}
                  />
                </div>
                <p className="text-sm text-soft">
                  {lookupMessage(messages, `registry.${module.key}.description`)}
                </p>
                {enabled && hasQuestions(module.key) ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => configure(module.key)}
                  >
                    <PencilIcon />
                    {t("editAnswers")}
                  </Button>
                ) : null}
                {enabled && module.key === "ROUTINES" ? (
                  <HabitList
                    habits={habits}
                    suggested={suggestedHabits}
                    disabled={pending}
                    onRemove={(id) => run(() => deleteHabit(id))}
                    onAdd={(name) => run(() => addSuggestedHabit(name))}
                  />
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>

      <Sheet
        open={configuring !== null}
        onClose={() => setConfiguring(null)}
        title={configuring ? name(configuring) : ""}
        busy={pending}
        footer={
          <>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => setConfiguring(null)}
              disabled={pending}
            >
              {t("cancel")}
            </Button>
            <Button
              size="lg"
              loading={pending}
              onClick={() => {
                if (!configuring) return;
                const key = configuring;
                run(
                  () => saveModuleSettings(key, answers),
                  () => setConfiguring(null),
                );
              }}
            >
              {t("save")}
            </Button>
          </>
        }
      >
        {error === "invalid" ? (
          <p
            role="alert"
            className="mb-4 rounded-bubble-sm bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {t("saveError")}
          </p>
        ) : null}
        {configuring ? (
          <ModuleQuestions moduleKey={configuring} answers={answers} onChange={setAnswers} />
        ) : null}
      </Sheet>
    </>
  );
}

function HabitList({
  habits,
  suggested,
  disabled,
  onRemove,
  onAdd,
}: {
  habits: RoutineHabit[];
  suggested: string[];
  disabled: boolean;
  onRemove: (id: string) => void;
  onAdd: (name: string) => void;
}) {
  const t = useTranslations("profilePage");
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted">{t("habits")}</h3>
      {habits.length === 0 ? <p className="text-sm text-muted">{t("noHabits")}</p> : null}
      <ul className="flex flex-wrap gap-2">
        {habits.map((habit) => (
          <li key={habit.id}>
            <span className="inline-flex h-9 items-center gap-1 rounded-full bg-module-routine/12 pr-1 pl-3 text-sm text-module-routine">
              {habit.name}
              <button
                type="button"
                aria-label={t("removeHabit", { name: habit.name })}
                disabled={disabled}
                onClick={() => onRemove(habit.id)}
                className="grid size-7 place-items-center rounded-full outline-none hover:bg-module-routine/15 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <CloseIcon className="size-4" />
              </button>
            </span>
          </li>
        ))}
      </ul>
      {suggested.length > 0 ? (
        <>
          <h3 className="mt-2 text-xs font-medium text-muted">{t("suggestedHabits")}</h3>
          <ul className="flex flex-wrap gap-2">
            {suggested.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={t("addHabit", { name })}
                  onClick={() => onAdd(name)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-module-routine/50 px-3 text-sm text-module-routine transition-colors outline-none hover:bg-module-routine/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50 motion-reduce:transition-none"
                >
                  <PlusIcon className="size-4" />
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

// ─── Suggestions ─────────────────────────────────────────────

export type SuggestionView = { id: string; field: ProfileField; value: string; reason: string };

export function SuggestionsPanel({ suggestions }: { suggestions: SuggestionView[] }) {
  const t = useTranslations("profilePage");
  const tFields = useTranslations("dump.profileFields");
  const label = useOptionLabels();
  const [pending, startTransition] = useTransition();

  const display = (s: SuggestionView) =>
    s.field === "chronotype"
      ? label.chronotype(s.value)
      : s.field === "dailyTime"
        ? label.dailyTime(s.value)
        : s.value;

  return (
    <ul className="flex flex-col gap-3">
      {suggestions.map((suggestion) => (
        <li key={suggestion.id}>
          <Card
            size="sm"
            className="flex flex-col gap-3 border-dashed border-accent/50 bg-accent/6"
          >
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted">{tFields(suggestion.field)}</span>
              <p className="font-medium text-fg">{display(suggestion)}</p>
              <p className="text-sm text-soft italic">{suggestion.reason}</p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => void (await resolveSuggestion(suggestion.id, true)))
                }
              >
                {t("accept")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => void (await resolveSuggestion(suggestion.id, false)))
                }
              >
                {t("dismiss")}
              </Button>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

// ─── Fuseau horaire ──────────────────────────────────────────

const noopSubscribe = () => () => {};

export function TimeZoneField({ value, zones }: { value: string; zones: string[] }) {
  const t = useTranslations("profilePage");
  const [current, setCurrent] = useState(value);
  const [, startTransition] = useTransition();
  // Fuseau du navigateur : lu côté client uniquement (null au rendu serveur).
  const detected = useSyncExternalStore(
    noopSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  );

  function select(next: string) {
    setCurrent(next);
    startTransition(async () => void (await updateTimeZone(next)));
  }

  const options = (zones.includes(current) ? zones : [current, ...zones]).map((zone) => ({
    value: zone,
    label: zone.replace(/_/g, " "),
  }));

  return (
    <div className="flex flex-col gap-2">
      <Select
        id="profile-time-zone"
        label={t("timeZone")}
        value={current}
        options={options}
        onChange={(event) => select(event.target.value)}
      />
      {detected && detected !== current ? (
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {t("timeZoneDetected", { timeZone: detected })}
          <Button variant="ghost" size="sm" onClick={() => select(detected)}>
            {t("useDetected")}
          </Button>
        </p>
      ) : null}
    </div>
  );
}

export function ProfileBlock({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
        {hint ? <p className="text-sm text-soft">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}
