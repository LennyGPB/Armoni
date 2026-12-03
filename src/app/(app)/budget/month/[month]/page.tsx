import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { StatTile } from "@/components/ui/info-group";
import { PageBackdrop } from "@/components/ui/page-backdrop";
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
        <>
          <section className="flex items-start gap-4 rounded-4xl bg-surface p-6 inset-shadow-glass">
            <FluidEntity size="sm" listening className="size-11 shrink-0" />
            <p className="font-display text-lg leading-snug text-fg">
              {summary.text ?? t("noText")}
            </p>
          </section>
          <div className="grid grid-cols-2 gap-3">
            <StatTile value={money(f.total)} label={t("total")} />
            <StatTile value={money(f.previousTotal)} label={t("previous")} />
            <StatTile value={f.expenseCount} label={t("count")} />
            {f.biggest ? (
              <StatTile
                value={money(f.biggest.amount)}
                label={`${t("biggest")} · ${f.biggest.label}`}
              />
            ) : null}
          </div>
          <ul className="flex flex-col gap-2">
            {f.categories.map((c) => (
              <li
                key={c.name}
                className="flex items-baseline justify-between rounded-3xl bg-surface px-5 py-3 text-sm inset-shadow-glass"
              >
                <span className="font-medium">{c.name}</span>
                <span className="text-soft tabular-nums">
                  {money(c.amount)} · {c.sharePercent} %
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
