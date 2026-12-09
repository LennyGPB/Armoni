import type { ReactNode } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { OutlineNeckX } from "@/components/daily/liquid-neck";
import { ListIcon, WalletIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { getMonthSummary } from "@/modules/budget/ai/summary";
import { BackBlob } from "@/modules/budget/components/back-link";
import { formatMoney } from "@/modules/budget/money";
import { getMainCurrency } from "@/modules/budget/service";

/** Résumé du mois : chiffres calculés + quelques phrases rédigées par l'IA à partir d'eux seuls. */
export default async function MonthPage({ params }: { params: Promise<{ month: string }> }) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { month } = await params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) notFound();
  const clock = await getUserClock(userId);
  const currency = await getMainCurrency(userId);
  const [t, format, locale, summary] = await Promise.all([
    getTranslations("budget.summary"),
    getFormatter(),
    getLocale(),
    getMonthSummary(userId, month, currency, clock.today),
  ]);
  const f = summary.figures;
  const money = (value: number) => formatMoney(Math.round(value * 100), currency, locale);
  const tBudget = await getTranslations("budget.categories");
  const label = format.dateTime(new Date(`${month}-15T12:00:00`), {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <BackBlob href="/budget" label={t("back")} />
        <h1 className="font-display text-2xl font-semibold tracking-tight first-letter:uppercase">
          {t("title", { month: label })}
        </h1>
      </div>
      {f.expenseCount === 0 ? (
        <p className="text-soft">{t("noData")}</p>
      ) : (
        <div className="flex flex-col">
          <LinkedBlocks>
            {/* Les phrases de FLUID : l'entité, et un bloc au trait à l'accent. */}
            <section className="flex items-start gap-4 rounded-4xl border border-accent/25 px-5 py-5">
              <FluidEntity size="sm" listening className="size-11 shrink-0" />
              <p className="font-display text-lg leading-snug text-fg">
                {summary.text ?? t("noText")}
              </p>
            </section>
            <ToneBlock tone="budget" icon={WalletIcon} title={t("total")}>
              <div className="flex flex-col gap-4 pt-3 pb-3">
                <p className="font-display text-5xl leading-none font-semibold tracking-tight tabular-nums">
                  {money(f.total)}
                </p>
                {/* Deux chiffres côte à côte, reliés par un col au trait. */}
                <div className="flex items-center">
                  <Figure value={money(f.previousTotal)} label={t("previous")} />
                  <OutlineNeckX />
                  <Figure value={f.expenseCount} label={t("count")} />
                </div>
                {f.biggest ? (
                  <Figure
                    value={money(f.biggest.amount)}
                    label={`${t("biggest")} · ${f.biggest.label}`}
                  />
                ) : null}
              </div>
            </ToneBlock>
            {f.categories.length > 0 ? (
              <ToneBlock tone="budget" icon={ListIcon} title={tBudget("title")}>
                <ul className="flex flex-col divide-y divide-border pt-1">
                  {f.categories.map((c) => (
                    <li
                      key={c.name}
                      className="flex items-baseline justify-between gap-3 py-3 text-sm"
                    >
                      <span className="font-medium">{c.name}</span>
                      <span className="text-soft tabular-nums">
                        {money(c.amount)} · {c.sharePercent} %
                      </span>
                    </li>
                  ))}
                </ul>
              </ToneBlock>
            ) : null}
          </LinkedBlocks>
        </div>
      )}
    </div>
  );
}

/** Un chiffre du mois : bordure fine, sans fond. */
function Figure({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-3xl border border-fg/15 px-4 py-3">
      <span className="font-display text-2xl leading-tight font-semibold tracking-tight tabular-nums">
        {value}
      </span>
      <span className="truncate text-xs text-muted">{label}</span>
    </div>
  );
}
