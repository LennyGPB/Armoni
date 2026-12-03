"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { CloseIcon } from "@/components/ui/icons";

import { acceptRecurring, saveEnvelope, stopSubscription } from "../actions";
import type { BudgetCategory, BudgetPeriodKey } from "../types";

/** Semaine / mois (puces reliées), dans l'URL. */
export function PeriodSwitch({ period }: { period: BudgetPeriodKey }) {
  const t = useTranslations("budget.period");
  const router = useRouter();
  return (
    <ChipGroup
      legend={t("legend")}
      hideLegend
      compact
      options={(["WEEK", "MONTH"] as const).map((value) => ({ value, label: t(value) }))}
      value={[period]}
      onChange={(next) => {
        if (next[0] === "WEEK" || next[0] === "MONTH")
          router.replace(next[0] === "MONTH" ? "/budget?period=month" : "/budget", {
            scroll: false,
          });
      }}
    />
  );
}

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return {
    pending,
    run: (action: () => Promise<{ ok: boolean }>) =>
      start(async () => {
        await action();
        router.refresh();
      }),
  };
}

/** Garder les enveloppes proposées. */
export function AcceptSuggestions({
  suggestions,
}: {
  suggestions: { period: BudgetPeriodKey; category: BudgetCategory | null; amount: number }[];
}) {
  const t = useTranslations("budget.suggestion");
  const { pending, run } = useRun();
  return (
    <Button
      size="sm"
      loading={pending}
      onClick={() =>
        run(async () => {
          for (const s of suggestions)
            await saveEnvelope({ period: s.period, category: s.category, amount: s.amount / 100 });
          return { ok: true };
        })
      }
    >
      {t("accept")}
    </Button>
  );
}

export function AcceptRecurring(props: { label: string; amountMinor: number; dayOfMonth: number }) {
  const t = useTranslations("budget.subscriptions");
  const { pending, run } = useRun();
  return (
    <Button size="sm" loading={pending} onClick={() => run(() => acceptRecurring(props))}>
      {t("recurringAccept")}
    </Button>
  );
}

export function StopSubscription({ id, name }: { id: string; name: string }) {
  const t = useTranslations("budget.subscriptions");
  const { pending, run } = useRun();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("stop", { name })}
      disabled={pending}
      onClick={() => run(() => stopSubscription(id))}
    >
      <CloseIcon />
    </Button>
  );
}
