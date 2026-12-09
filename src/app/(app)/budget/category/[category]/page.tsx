import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { HistoryIcon, WalletIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { BackBlob } from "@/modules/budget/components/back-link";
import { ExpenseEditor } from "@/modules/budget/components/budget-sheets";
import { formatMoney } from "@/modules/budget/money";
import { periodRange } from "@/modules/budget/periods";
import { getExpenses, getMainCurrency } from "@/modules/budget/service";
import { signed } from "@/modules/budget/totals";
import { BUDGET_CATEGORIES } from "@/modules/budget/types";

/** Détail d'une catégorie : total du mois et ses dépenses. */
export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { category: raw } = await params;
  const category = BUDGET_CATEGORIES.find((c) => c === raw);
  if (!category) notFound();
  const clock = await getUserClock(userId);
  const [t, tCat, format, locale, currency, expenses] = await Promise.all([
    getTranslations("budget"),
    getTranslations("dump.categories"),
    getFormatter(),
    getLocale(),
    getMainCurrency(userId),
    getExpenses(userId, periodRange("MONTH", clock.today)),
  ]);
  const lines = expenses.filter((e) => e.category === category);
  const total = Math.max(
    0,
    lines.reduce((sum, e) => sum + signed(e), 0),
  );
  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <BackBlob href="/budget" label={t("category.back")} />
        <h1 className="font-display text-2xl font-semibold tracking-tight">{tCat(category)}</h1>
      </div>
      <div className="flex flex-col">
        <LinkedBlocks>
          <ToneBlock tone="budget" icon={WalletIcon} title={t("category.total")}>
            <p className="pt-3 pb-4 font-display text-5xl leading-none font-semibold tracking-tight tabular-nums">
              {formatMoney(total, currency, locale)}
            </p>
          </ToneBlock>
          <ToneBlock tone="budget" icon={HistoryIcon} title={t("expenses.title")}>
            {lines.length === 0 ? (
              <p className="pt-3 pb-4 text-sm text-muted">{t("category.empty")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border pt-1">
                {lines.map((e) => (
                  <li key={e.id}>
                    <ExpenseEditor
                      draft={{
                        id: e.id,
                        kind: e.kind,
                        amount: String(e.amountMinor / 100),
                        currency: e.currency,
                        category: e.category,
                        label: e.label,
                        date: e.date,
                      }}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{e.label}</span>
                        <span className="text-xs text-muted first-letter:uppercase">
                          {format.dateTime(new Date(`${e.date}T12:00:00`), {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })}
                        </span>
                      </span>
                      <span className="font-display font-semibold tabular-nums">
                        {e.kind === "REFUND" ? "+" : ""}
                        {formatMoney(e.mainMinor, currency, locale)}
                      </span>
                    </ExpenseEditor>
                  </li>
                ))}
              </ul>
            )}
          </ToneBlock>
        </LinkedBlocks>
      </div>
    </div>
  );
}
