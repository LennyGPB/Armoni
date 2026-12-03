"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useId } from "react";

import { BareInput } from "@/components/ui/bare-input";
import { ChipGroup } from "@/components/ui/chip-group";
import { savingsGoalSchema, type SavingsGoal } from "@/modules/registry";

/** Échéances proposées, en mois à partir d'aujourd'hui. */
const DEADLINES = [3, 6, 12, 24] as const;

function monthsFromNow(months: number): string {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function currencySymbol(locale: string, currency: string): string {
  try {
    return (
      new Intl.NumberFormat(locale, { style: "currency", currency })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value ?? currency
    );
  } catch {
    return currency;
  }
}

/**
 * Objectif d'épargne, en style « page blanche » : nom, grand montant avec la devise du module,
 * échéance en puces (dans 3 mois, 6 mois, 1 an, 2 ans) plutôt qu'un sélecteur de mois.
 */
export function SavingsGoalField({
  value,
  currency,
  onChange,
}: {
  value: unknown;
  currency: string;
  onChange: (value: SavingsGoal | undefined) => void;
}) {
  const t = useTranslations("registryCommon");
  const locale = useLocale();
  const format = useFormatter();
  const uid = useId();
  const parsed = savingsGoalSchema.safeParse(value);
  const goal: SavingsGoal = parsed.success
    ? parsed.data
    : { name: "", amount: null, deadline: null };

  function update(patch: Partial<SavingsGoal>) {
    const next = { ...goal, ...patch };
    // Objectif vide = pas d'objectif.
    onChange(next.name || next.amount || next.deadline ? next : undefined);
  }

  const options = DEADLINES.map((months) => ({
    value: monthsFromNow(months),
    label: t(`goalIn${months}`),
  }));
  const deadlineDate = goal.deadline ? new Date(`${goal.deadline}-01T12:00:00`) : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-soft">{t("goalName")}</p>
        <BareInput
          id={`${uid}-name`}
          label={t("goalName")}
          placeholder={t("goalNamePlaceholder")}
          defaultValue={goal.name}
          maxLength={60}
          onChange={(event) => update({ name: event.target.value })}
        />
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-soft">{t("goalAmount")}</p>
        <div className="flex items-center gap-2">
          <BareInput
            id={`${uid}-amount`}
            label={t("goalAmount")}
            inputMode="decimal"
            placeholder="0"
            defaultValue={goal.amount ?? ""}
            className="w-40 text-4xl tabular-nums"
            onChange={(event) => {
              const amount = Number(event.target.value.replace(/\s/g, "").replace(",", "."));
              update({ amount: event.target.value.trim() && amount > 0 ? amount : null });
            }}
          />
          <span aria-hidden className="font-display text-3xl text-muted">
            {currencySymbol(locale, currency)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <ChipGroup
          legend={t("goalDeadline")}
          options={options}
          value={goal.deadline ? [goal.deadline] : []}
          onChange={(next) => update({ deadline: next[0] ?? null })}
        />
        {deadlineDate ? (
          <p className="animate-rise text-sm text-muted motion-reduce:animate-none">
            {t("goalDeadlineValue", {
              date: format.dateTime(deadlineDate, { month: "long", year: "numeric" }),
            })}
          </p>
        ) : null}
      </div>
    </div>
  );
}
