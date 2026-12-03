"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { PencilIcon, TrashIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  EXPENSE_CATEGORIES,
  MEAL_MOMENTS,
  PRIORITIES,
  proposedActionSchema,
  TOOL_META,
  type ProposedAction,
  type ToolName,
} from "@/lib/ai/dump/schemas";
import { summarizeAction } from "@/lib/ai/dump/summary";
import { LIST_STATUSES, READING_EVENTS } from "@/modules/reading/dump/definitions";
import { NOTE_KINDS } from "@/modules/reading/types";
import { HABIT_FREQUENCIES, HABIT_MOMENTS } from "@/modules/routines/types";
import { SPORT_EQUIPMENT, SPORT_GOALS } from "@/modules/sport/dump/definitions";
import { FOOD_DIETS } from "@/modules/food/dump/definitions";
import { BOOKING_KINDS } from "@/modules/travel/types";
import { cn } from "@/lib/utils";

import { moduleTone } from "./module-tone";

/** Action en cours d'édition : les champs sont libres, la validation dit si elle est confirmable. */
export type DraftAction = {
  id: string;
  tool: ToolName;
  summary: string;
  args: Record<string, unknown>;
};

export function toDraft(action: ProposedAction): DraftAction {
  return { id: action.id, tool: action.tool, summary: action.summary, args: { ...action.args } };
}

type FieldKey =
  | "title"
  | "date"
  | "time"
  | "priority"
  | "content"
  | "tags"
  | "amount"
  | "currency"
  | "category"
  | "label"
  | "name"
  | "quantity"
  | "book"
  | "author"
  | "pages"
  | "percent"
  | "note"
  | "activity"
  | "durationMin"
  | "details"
  | "description"
  | "meal"
  | "habit"
  | "destination"
  | "period"
  | "notes"
  | "event"
  | "page"
  | "kind"
  | "status"
  | "frequency"
  | "timesPerWeek"
  | "moment"
  | "minutes"
  | "distanceKm"
  | "sets"
  | "reps"
  | "weightKg"
  | "exercise"
  | "goal"
  | "equipment"
  | "sessionsPerWeek"
  | "diet"
  | "avoid"
  | "dislike"
  | "reference"
  | "text";

type OptionSet =
  | "priorities"
  | "categories"
  | "meals"
  | "readingEvents"
  | "noteKinds"
  | "listStatuses"
  | "habitFrequencies"
  | "habitMoments"
  | "sportGoals"
  | "sportEquipment"
  | "expenseKinds"
  | "foodDiets"
  | "bookingKinds";

type FieldDef = {
  key: FieldKey;
  kind: "text" | "textarea" | "number" | "date" | "time" | "select" | "tags" | "habit";
  /** Libellé, si différent de la clé (ex. `name` d'une habitude ≠ `name` d'un article). */
  labelKey?: string;
  /** Peut être vidé (→ null). */
  nullable?: boolean;
  options?: OptionSet;
  /** Occupe toute la largeur de la grille. */
  wide?: boolean;
};

const FIELDS: Record<Exclude<ToolName, "suggestProfileUpdate">, FieldDef[]> = {
  createTask: [
    { key: "title", kind: "text", wide: true },
    { key: "date", kind: "date", nullable: true },
    { key: "time", kind: "time", nullable: true },
    { key: "priority", kind: "select", options: "priorities", nullable: true, wide: true },
  ],
  createNote: [
    { key: "content", kind: "textarea", wide: true },
    { key: "tags", kind: "tags", wide: true },
  ],
  logExpense: [
    { key: "amount", kind: "number" },
    { key: "currency", kind: "text" },
    { key: "label", kind: "text", wide: true },
    { key: "category", kind: "select", options: "categories" },
    { key: "kind", kind: "select", options: "expenseKinds" },
    { key: "date", kind: "date" },
  ],
  addSavings: [
    { key: "amount", kind: "number" },
    { key: "currency", kind: "text" },
    { key: "goal", kind: "text", labelKey: "savingsGoal", wide: true },
    { key: "date", kind: "date" },
  ],
  updateFoodProfile: [
    { key: "diet", kind: "select", options: "foodDiets", nullable: true },
    { key: "avoid", kind: "text", nullable: true },
    { key: "dislike", kind: "text", nullable: true },
  ],
  addShoppingItem: [
    { key: "name", kind: "text" },
    { key: "quantity", kind: "text", nullable: true },
  ],
  logReading: [
    { key: "book", kind: "text", wide: true },
    { key: "event", kind: "select", options: "readingEvents", wide: true },
    { key: "pages", kind: "number", nullable: true },
    { key: "page", kind: "number", nullable: true },
    { key: "percent", kind: "number", nullable: true },
    { key: "date", kind: "date" },
    { key: "note", kind: "textarea", nullable: true, wide: true },
  ],
  saveBookNote: [
    { key: "book", kind: "text", wide: true },
    { key: "kind", kind: "select", options: "noteKinds" },
    { key: "page", kind: "number", nullable: true },
    { key: "content", kind: "textarea", wide: true },
  ],
  addBookToList: [
    { key: "book", kind: "text", wide: true },
    { key: "author", kind: "text", nullable: true },
    { key: "status", kind: "select", options: "listStatuses" },
  ],
  logWorkout: [
    { key: "activity", kind: "text", wide: true },
    { key: "durationMin", kind: "number", nullable: true },
    { key: "distanceKm", kind: "number", nullable: true },
    { key: "exercise", kind: "text", nullable: true, wide: true },
    { key: "sets", kind: "number", nullable: true },
    { key: "reps", kind: "number", nullable: true },
    { key: "weightKg", kind: "number", nullable: true },
    { key: "date", kind: "date" },
    { key: "details", kind: "text", nullable: true, wide: true },
  ],
  updateSportProfile: [
    { key: "goal", kind: "select", options: "sportGoals", nullable: true },
    { key: "equipment", kind: "select", options: "sportEquipment", nullable: true },
    { key: "sessionsPerWeek", kind: "number", nullable: true },
  ],
  logMeal: [
    { key: "description", kind: "text", wide: true },
    { key: "meal", kind: "select", options: "meals", nullable: true },
    { key: "date", kind: "date" },
  ],
  checkHabit: [
    { key: "habit", kind: "habit", wide: true },
    { key: "date", kind: "date" },
  ],
  createHabit: [
    { key: "name", kind: "text", labelKey: "habitName", wide: true },
    { key: "frequency", kind: "select", options: "habitFrequencies" },
    { key: "timesPerWeek", kind: "number", nullable: true },
    { key: "moment", kind: "select", options: "habitMoments", nullable: true },
    { key: "minutes", kind: "number", nullable: true },
  ],
  addBooking: [
    { key: "title", kind: "text", wide: true },
    { key: "kind", kind: "select", options: "bookingKinds" },
    { key: "date", kind: "date", nullable: true },
    { key: "time", kind: "time", nullable: true },
    { key: "destination", kind: "text", nullable: true },
    { key: "reference", kind: "text", nullable: true },
  ],
  addTripMoment: [
    { key: "text", kind: "textarea", wide: true },
    { key: "date", kind: "date" },
  ],
  saveTripIdea: [
    { key: "destination", kind: "text" },
    { key: "period", kind: "text", nullable: true },
    { key: "notes", kind: "textarea", nullable: true, wide: true },
  ],
};

function toInputValue(value: unknown, kind: FieldDef["kind"]): string {
  if (value === null || value === undefined) return "";
  if (kind === "tags" && Array.isArray(value)) return value.join(", ");
  return String(value);
}

function fromInputValue(raw: string, field: FieldDef): unknown {
  const value = raw.trim();
  switch (field.kind) {
    case "number":
      return value === "" ? null : Number(value.replace(",", "."));
    case "tags":
      return value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
    case "text":
    case "textarea":
      return value === "" && field.nullable ? null : raw;
    default:
      return value === "" ? null : value;
  }
}

type ActionCardProps = {
  draft: DraftAction;
  onChange: (draft: DraftAction) => void;
  onRemove: () => void;
};

export function ActionCard({ draft, onChange, onRemove }: ActionCardProps) {
  const t = useTranslations("dump");
  const tSummary = useTranslations("dump.summary");
  const locale = useLocale();
  const uid = useId();
  const [editing, setEditing] = useState(false);

  const validation = useMemo(() => proposedActionSchema.safeParse(draft), [draft]);
  const invalidKeys = useMemo(() => {
    if (validation.success) return new Set<string>();
    return new Set(
      validation.error.issues
        .filter((issue) => issue.path[0] === "args")
        .map((issue) => String(issue.path[1])),
    );
  }, [validation]);

  const summary = validation.success
    ? summarizeAction(validation.data, (key, values) => tSummary(key, values), locale)
    : draft.summary;
  const moduleKey = TOOL_META[draft.tool].module;
  const fieldsId = `${uid}-fields`;
  const showFields = editing || !validation.success;

  function optionsFor(set: OptionSet, nullable: boolean) {
    const empty = nullable ? [{ value: "", label: t("fields.none") }] : [];
    switch (set) {
      case "priorities":
        return [
          ...empty,
          ...PRIORITIES.map((value) => ({ value, label: t(`priorities.${value}`) })),
        ];
      case "categories":
        return [
          ...empty,
          ...EXPENSE_CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) })),
        ];
      case "meals":
        return [...empty, ...MEAL_MOMENTS.map((value) => ({ value, label: t(`meals.${value}`) }))];
      case "readingEvents":
        return READING_EVENTS.map((value) => ({ value, label: t(`readingEvents.${value}`) }));
      case "noteKinds":
        return NOTE_KINDS.map((value) => ({ value, label: t(`noteKinds.${value}`) }));
      case "listStatuses":
        return LIST_STATUSES.map((value) => ({ value, label: t(`listStatuses.${value}`) }));
      case "habitFrequencies":
        return HABIT_FREQUENCIES.map((value) => ({ value, label: t(`habitFrequencies.${value}`) }));
      case "bookingKinds":
        return BOOKING_KINDS.map((value) => ({ value, label: t(`bookingKinds.${value}`) }));
      case "foodDiets":
        return [
          ...empty,
          ...FOOD_DIETS.map((value) => ({ value, label: t(`foodDiets.${value}`) })),
        ];
      case "expenseKinds":
        return (["EXPENSE", "REFUND"] as const).map((value) => ({
          value,
          label: t(`expenseKinds.${value}`),
        }));
      case "sportGoals":
        return [
          ...empty,
          ...SPORT_GOALS.map((value) => ({ value, label: t(`sportGoals.${value}`) })),
        ];
      case "sportEquipment":
        return [
          ...empty,
          ...SPORT_EQUIPMENT.map((value) => ({ value, label: t(`sportEquipment.${value}`) })),
        ];
      case "habitMoments":
        return [
          ...empty,
          ...HABIT_MOMENTS.map((value) => ({ value, label: t(`habitMoments.${value}`) })),
        ];
    }
  }

  // Livre retrouvé par le serveur (module Lecture) : couverture et place dans la bibliothèque.
  const bookInfo =
    draft.tool === "logReading" || draft.tool === "saveBookNote" || draft.tool === "addBookToList"
      ? {
          cover: typeof draft.args.cover === "string" ? draft.args.cover : null,
          inLibrary: draft.args.inLibrary === true,
        }
      : null;

  function update(field: FieldDef, raw: string) {
    onChange({ ...draft, args: { ...draft.args, [field.key]: fromInputValue(raw, field) } });
  }

  return (
    <li
      className={cn(
        "flex animate-rise flex-col gap-4 rounded-bubble border bg-surface p-4 motion-reduce:animate-none",
        validation.success ? "border-border" : "border-danger/60",
      )}
    >
      <div className="flex items-start gap-2">
        {bookInfo ? (
          <span className="relative mt-1 block h-16 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-bg">
            {bookInfo.cover ? (
              <Image src={bookInfo.cover} alt="" fill sizes="44px" className="object-cover" />
            ) : null}
          </span>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={moduleTone(moduleKey)}>
              {moduleKey ? t(`moduleNames.${moduleKey}`) : t("general")}
            </Chip>
            <span className="text-xs text-muted">{t(`tools.${draft.tool}`)}</span>
          </div>
          <p className="font-medium break-words text-fg">{summary}</p>
          {bookInfo && draft.tool !== "addBookToList" ? (
            <p className="text-xs text-muted">
              {bookInfo.inLibrary ? t("inLibrary") : t("notInLibrary")}
            </p>
          ) : null}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("editAction", { summary })}
          aria-expanded={showFields}
          aria-controls={fieldsId}
          onClick={() => setEditing((value) => !value)}
          className="shrink-0"
        >
          <PencilIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("deleteAction", { summary })}
          onClick={onRemove}
          className="shrink-0"
        >
          <TrashIcon />
        </Button>
      </div>

      <div id={fieldsId} hidden={!showFields} className="grid grid-cols-2 gap-3">
        {(draft.tool === "suggestProfileUpdate" ? [] : FIELDS[draft.tool]).map((field) => {
          const id = `${uid}-${field.key}`;
          const label = t(`fields.${(field.labelKey ?? field.key) as FieldKey}`);
          const error = invalidKeys.has(field.key) ? t("fieldInvalid") : undefined;
          const defaultValue = toInputValue(draft.args[field.key], field.kind);
          const onValue = (raw: string) => update(field, raw);

          return (
            <div key={field.key} className={cn(field.wide && "col-span-2")}>
              {field.kind === "habit" ? (
                <HabitField
                  id={id}
                  label={label}
                  error={error}
                  args={draft.args}
                  onChange={(args) => onChange({ ...draft, args: { ...draft.args, ...args } })}
                />
              ) : field.kind === "textarea" ? (
                <Textarea
                  id={id}
                  label={label}
                  error={error}
                  defaultValue={defaultValue}
                  rows={3}
                  onChange={(event) => onValue(event.target.value)}
                />
              ) : field.kind === "select" && field.options ? (
                <Select
                  id={id}
                  label={label}
                  error={error}
                  defaultValue={defaultValue}
                  options={optionsFor(field.options, Boolean(field.nullable))}
                  onChange={(event) => onValue(event.target.value)}
                />
              ) : (
                <Input
                  id={id}
                  label={label}
                  error={error}
                  defaultValue={defaultValue}
                  type={field.kind === "date" || field.kind === "time" ? field.kind : "text"}
                  inputMode={field.kind === "number" ? "decimal" : undefined}
                  autoCapitalize={field.key === "currency" ? "characters" : undefined}
                  onChange={(event) => onValue(event.target.value)}
                />
              )}
            </div>
          );
        })}
      </div>
    </li>
  );
}

const NEW_HABIT = "__new__";

/**
 * Habitude d'une coche (module Routines) : retrouvée par le serveur, à choisir parmi plusieurs,
 * ou à créer si aucune ne correspond.
 */
function HabitField({
  id,
  label,
  error,
  args,
  onChange,
}: {
  id: string;
  label: string;
  error?: string;
  args: Record<string, unknown>;
  onChange: (args: Record<string, unknown>) => void;
}) {
  const t = useTranslations("dump");
  const habit = typeof args.habit === "string" ? args.habit : "";
  const candidates = Array.isArray(args.candidates)
    ? args.candidates.filter(
        (c): c is { id: string; name: string } =>
          typeof c === "object" && c !== null && "id" in c && "name" in c,
      )
    : [];
  if (candidates.length === 0) {
    return (
      <div className="flex flex-col gap-1.5">
        <Input
          id={id}
          label={label}
          error={error}
          defaultValue={habit}
          onChange={(event) => onChange({ habit: event.target.value, habitId: null, create: true })}
        />
        {args.create === true ? (
          <p className="text-xs text-muted">{t("habitWillBeCreated")}</p>
        ) : null}
      </div>
    );
  }
  const value = typeof args.habitId === "string" ? args.habitId : NEW_HABIT;
  return (
    <Select
      id={id}
      label={t("habitChoose")}
      error={error}
      defaultValue={value}
      options={[
        ...candidates.map((c) => ({ value: c.id, label: c.name })),
        { value: NEW_HABIT, label: t("habitCreateOption", { name: habit }) },
      ]}
      onChange={(event) => {
        const picked = candidates.find((c) => c.id === event.target.value);
        onChange(
          picked
            ? { habitId: picked.id, habit: picked.name, create: false }
            : { habitId: null, create: true },
        );
      }}
    />
  );
}
