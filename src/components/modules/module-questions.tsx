"use client";

import { useMessages, useTranslations } from "next-intl";
import { useId } from "react";

import { BareInput } from "@/components/ui/bare-input";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { QuestionHeader } from "@/components/ui/question-header";
import { lookupMessage } from "@/i18n/lookup";
import {
  MODULES,
  readBooks,
  screenQuestions,
  type ModuleAnswers,
  type ModuleKey,
  type ModuleQuestion,
} from "@/modules/registry";

import { BooksInput } from "./books-input";
import { SavingsGoalField } from "./savings-goal-field";

type ModuleQuestionsProps = {
  moduleKey: ModuleKey;
  /** Un seul écran (onboarding) ; toutes les questions si absent (page Profil). */
  screen?: number;
  answers: ModuleAnswers;
  onChange: (answers: ModuleAnswers) => void;
};

/** Questions d'un module, générées depuis le registre (onboarding et page Profil). */
export function ModuleQuestions({ moduleKey, screen, answers, onChange }: ModuleQuestionsProps) {
  const questions =
    screen === undefined
      ? MODULES[moduleKey].onboardingQuestions
      : screenQuestions(moduleKey, screen);
  // Devise choisie dans le module (Budget), pour afficher les montants.
  const currency = typeof answers.currency === "string" ? answers.currency : "EUR";
  return (
    <div className="flex flex-col gap-10">
      {questions.map((question) => (
        <QuestionField
          key={question.id}
          moduleKey={moduleKey}
          currency={currency}
          question={question}
          value={answers[question.id]}
          onChange={(value) => onChange({ ...answers, [question.id]: value })}
        />
      ))}
    </div>
  );
}

/** Liste de choix ; une ancienne réponse en choix unique (texte) devient une liste d'un élément. */
const asStrings = (value: unknown): string[] =>
  typeof value === "string" && value
    ? [value]
    : Array.isArray(value)
      ? value.filter((v): v is string => typeof v === "string")
      : [];

/** A-t-on répondu à au moins une question de la liste ? (bouton « Passer » sinon). */
export function hasAnswer(questions: readonly ModuleQuestion[], answers: ModuleAnswers): boolean {
  return questions.some((question) => {
    const value = answers[question.id];
    if (value === undefined || value === null || value === "") return false;
    return !Array.isArray(value) || value.length > 0;
  });
}

function QuestionField({
  moduleKey,
  currency,
  question,
  value,
  onChange,
}: {
  moduleKey: ModuleKey;
  currency: string;
  question: ModuleQuestion;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const messages = useMessages();
  const t = useTranslations("registryCommon");
  const uid = useId();
  const base = `registry.${moduleKey}.questions.${question.id}`;
  const text = (key: string) => lookupMessage(messages, `${base}.${key}`);
  const label = text("label") ?? question.id;
  const hint = text("hint");

  if (question.kind === "single" || question.kind === "multi") {
    const options = question.options.map((option) => ({
      value: option,
      label: text(`options.${option}`) ?? option,
    }));
    const selected =
      question.kind === "single"
        ? typeof value === "string" && value
          ? [value]
          : []
        : asStrings(value);
    return (
      <ChipGroup
        legend={label}
        hint={hint}
        options={options}
        value={selected}
        multiple={question.kind === "multi"}
        max={question.kind === "multi" ? question.max : undefined}
        other={
          question.allowOther
            ? { label: t("other"), inputLabel: t("otherLabel"), placeholder: t("otherPlaceholder") }
            : undefined
        }
        onChange={(next) => onChange(question.kind === "single" ? (next[0] ?? undefined) : next)}
      />
    );
  }

  return (
    <div role="group" aria-labelledby={`${uid}-label`} className="flex flex-col gap-4">
      <QuestionHeader id={`${uid}-label`} label={label} hint={hint} />
      <QuestionControl
        uid={uid}
        label={label}
        question={question}
        value={value}
        placeholder={text("placeholder")}
        unit={text("unit")}
        currency={currency}
        onChange={onChange}
      />
    </div>
  );
}

function QuestionControl({
  uid,
  label,
  question,
  value,
  placeholder,
  unit,
  currency,
  onChange,
}: {
  uid: string;
  label: string;
  question: Exclude<ModuleQuestion, { kind: "single" | "multi" }>;
  value: unknown;
  placeholder?: string;
  unit?: string;
  currency: string;
  onChange: (value: unknown) => void;
}) {
  const t = useTranslations("registryCommon");

  switch (question.kind) {
    case "text":
      return (
        <BareInput
          id={`${uid}-text`}
          label={label}
          placeholder={placeholder}
          defaultValue={typeof value === "string" ? value : ""}
          maxLength={question.maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case "number": {
      const current = typeof value === "number" ? value : null;
      const set = (next: number) => onChange(Math.min(question.max, Math.max(question.min, next)));
      return (
        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            size="icon"
            className="size-12 text-xl"
            aria-label={t("decrease")}
            disabled={current !== null && current <= question.min}
            onClick={() => set((current ?? question.min + 1) - 1)}
          >
            −
          </Button>
          <output
            key={current ?? "none"}
            aria-live="polite"
            className="min-w-14 animate-pop text-center font-display text-4xl font-semibold tabular-nums motion-reduce:animate-none"
          >
            {current ?? "–"}
          </output>
          <Button
            variant="secondary"
            size="icon"
            className="size-12 text-xl"
            aria-label={t("increase")}
            disabled={current !== null && current >= question.max}
            onClick={() => set((current ?? question.min) + 1)}
          >
            +
          </Button>
          {unit ? <span className="text-soft">{unit}</span> : null}
        </div>
      );
    }
    case "books":
      return (
        <BooksInput
          label={label}
          placeholder={placeholder}
          value={readBooks(value)}
          maxItems={question.maxItems}
          onChange={onChange}
        />
      );
    case "goal":
      return <SavingsGoalField value={value} currency={currency} onChange={onChange} />;
  }
}
