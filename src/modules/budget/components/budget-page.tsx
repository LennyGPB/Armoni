import type { CSSProperties } from "react";
import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import {
  ArrowRightIcon,
  HistoryIcon,
  ListIcon,
  RepeatIcon,
  SparkIcon,
  StarIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { getUserClock } from "@/lib/daily/clock";
import { cn } from "@/lib/utils";

import { formatMoney } from "../money";
import { getBudgetOverview, type BudgetOverview } from "../service";
import type { BudgetPeriodKey } from "../types";
import {
  AcceptRecurring,
  AcceptSuggestions,
  PeriodSwitch,
  StopSubscription,
} from "./budget-controls";
import {
  AddExpenseButton,
  DepositButton,
  EnvelopeButton,
  ExpenseEditor,
  GoalButton,
  SubscriptionButton,
} from "./budget-sheets";

/** Contenu d'un bloc (sous l'en-tête du `ToneBlock`). */
const BODY = "flex flex-col gap-4 pt-3 pb-3";

/**
 * Page Budget (/budget) : la semaine ou le mois (enveloppe en jauge liquide, comparaison),
 * la répartition par catégorie, les dernières dépenses par jour, l'épargne, les abonnements.
 * D.A. de l'accueil : un bloc à bordure par section, reliés par un col liquide.
 */
export async function BudgetPage({ userId, period }: { userId: string; period: BudgetPeriodKey }) {
  const clock = await getUserClock(userId);
  const [t, overview, locale] = await Promise.all([
    getTranslations("budget"),
    getBudgetOverview(clock, period),
    getLocale(),
  ]);
  const money = (minor: number) => formatMoney(minor, overview.mainCurrency, locale);

  return (
    <div className="flex flex-col gap-8 pb-20">
      <PageBackdrop />
      <h1 className="sr-only">{t("title")}</h1>
      <PeriodSwitch period={period} />
      <div className="flex flex-col">
        <LinkedBlocks>
          <Hero overview={overview} money={money} />
          {overview.suggestions.length > 0 ? (
            <Suggestions overview={overview} money={money} />
          ) : null}
          <Categories overview={overview} money={money} />
          <Expenses overview={overview} money={money} />
          <Goals overview={overview} money={money} />
          <Subscriptions overview={overview} money={money} />
        </LinkedBlocks>
      </div>
      <Link
        href={`/budget/month/${clock.today.slice(0, 7)}`}
        className={cn(SECTION_ACTION, "self-start")}
      >
        {t("summary.link")}
        <ArrowRightIcon />
      </Link>
      <AddExpenseButton currency={overview.mainCurrency} today={clock.today} />
    </div>
  );
}

type Money = (minor: number) => string;

async function Hero({ overview, money }: { overview: BudgetOverview; money: Money }) {
  const t = await getTranslations("budget.hero");
  const env = overview.envelope;
  return (
    <ToneBlock tone="budget" icon={WalletIcon} title={t("spent")} titleId="budget-hero">
      <div className={cn(BODY, "gap-5")}>
        <div className="flex flex-col gap-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-5xl leading-none font-semibold tracking-tight tabular-nums">
              {money(overview.totals.total)}
            </span>
            {env ? (
              <span className="text-soft">{t("of", { amount: money(env.status.amount) })}</span>
            ) : null}
          </p>
          {overview.change !== null ? (
            <p className="text-sm text-muted tabular-nums">
              {t("change", {
                value: overview.change > 0 ? `+${overview.change}` : overview.change,
                period: overview.period,
              })}
            </p>
          ) : null}
        </div>
        {env ? (
          <div className="flex flex-col gap-2.5">
            <LiquidTube
              percent={Math.min(100, env.status.ratio * 100)}
              tone="budget"
              label={t("gauge")}
              valueText={`${Math.round(env.status.ratio * 100)} %`}
            />
            <p
              className={cn(
                "text-sm font-medium tabular-nums",
                env.status.level === "over" ? "text-danger" : "text-soft",
              )}
            >
              {env.status.left >= 0
                ? t("left", { amount: money(env.status.left) })
                : t("over", { amount: money(-env.status.left) })}
            </p>
            {env.status.level !== "ok" ? (
              <p className="rounded-2xl bg-module-budget/10 px-4 py-3 text-sm text-soft">
                {env.status.level === "over" ? t("overHint") : t("warning")}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted">{t("noEnvelope")}</p>
        )}
        <div className="self-start">
          <EnvelopeButton
            label={env ? t("editEnvelope") : t("setEnvelope")}
            initial={{
              id: env?.id,
              period: env?.period ?? overview.period,
              category: null,
              amount: env ? String(env.status.amount / 100) : "",
            }}
          />
        </div>
      </div>
    </ToneBlock>
  );
}

async function Suggestions({ overview, money }: { overview: BudgetOverview; money: Money }) {
  const [t, tCat] = await Promise.all([
    getTranslations("budget.suggestion"),
    getTranslations("dump.categories"),
  ]);
  const week = overview.suggestions.find((s) => s.period === "WEEK");
  const month = overview.suggestions.find((s) => s.period === "MONTH" && s.category);
  return (
    <ToneBlock tone="entity" icon={SparkIcon} title={t("title")} titleId="budget-suggestion">
      <div className={cn(BODY, "gap-3")}>
        <p className="text-sm leading-relaxed text-soft">
          {week ? t("week", { amount: money(week.amount) }) : null}{" "}
          {month?.category
            ? t("month", {
                amount: money(month.amount),
                category: tCat(month.category).toLowerCase(),
              })
            : null}
        </p>
        <div className="self-end">
          <AcceptSuggestions suggestions={overview.suggestions} />
        </div>
      </div>
    </ToneBlock>
  );
}

async function Categories({ overview, money }: { overview: BudgetOverview; money: Money }) {
  const [t, tCat] = await Promise.all([
    getTranslations("budget.categories"),
    getTranslations("dump.categories"),
  ]);
  const rows = overview.totals.byCategory;
  return (
    <ToneBlock tone="budget" icon={ListIcon} title={t("title")} titleId="budget-categories">
      <div className={BODY}>
        {rows.length === 0 ? (
          <p className="text-sm text-muted">{t("empty")}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {rows.map((row) => (
              <li key={row.category}>
                <Link
                  href={`/budget/category/${row.category}`}
                  aria-label={t("detail", { name: tCat(row.category) })}
                  className="group flex flex-col gap-1.5 rounded-2xl py-2 outline-none focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{tCat(row.category)}</span>
                    <span className="text-soft tabular-nums">
                      {money(row.total)}{" "}
                      <span className="text-xs text-muted">· {Math.round(row.share * 100)} %</span>
                    </span>
                  </span>
                  {/* Barre de répartition : une seule couleur (celle du Budget), bout arrondi. */}
                  <span aria-hidden className="h-2 overflow-hidden rounded-full bg-fg/6">
                    <span
                      className="block h-full w-(--fill) rounded-full bg-module-budget transition-[width] duration-700 group-hover:opacity-80 motion-reduce:transition-none"
                      style={
                        {
                          "--fill": `${Math.max(2, Math.round(row.share * 100))}%`,
                        } as CSSProperties
                      }
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ToneBlock>
  );
}

async function Expenses({ overview, money }: { overview: BudgetOverview; money: Money }) {
  const [t, tCat, format, locale] = await Promise.all([
    getTranslations("budget.expenses"),
    getTranslations("dump.categories"),
    getFormatter(),
    getLocale(),
  ]);
  const days = new Map<string, typeof overview.expenses>();
  for (const e of overview.expenses) days.set(e.date, [...(days.get(e.date) ?? []), e]);
  return (
    <ToneBlock tone="budget" icon={HistoryIcon} title={t("title")} titleId="budget-expenses">
      <div className={cn(BODY, "gap-3")}>
        {days.size === 0 ? (
          <p className="text-sm text-muted">{t("empty")}</p>
        ) : (
          [...days].map(([day, lines]) => (
            <div
              key={day}
              className="flex flex-col border-t border-fg/8 pt-2 first:border-t-0 first:pt-0"
            >
              <h3 className="pt-1 pb-1 text-xs font-semibold tracking-[0.2em] text-muted uppercase">
                {format.dateTime(new Date(`${day}T12:00:00`), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h3>
              <ul className="flex flex-col divide-y divide-border">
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
                      <span
                        aria-hidden
                        className="size-2.5 shrink-0 rotate-45 rounded-drop bg-module-budget"
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{e.label}</span>
                        <span className="text-xs text-muted">
                          {e.kind === "REFUND"
                            ? t("refund")
                            : e.source === "SUBSCRIPTION"
                              ? t("subscription")
                              : tCat(e.category)}
                          {e.currency !== overview.mainCurrency
                            ? ` · ${formatMoney(e.amountMinor, e.currency, locale)}`
                            : ""}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "font-display font-semibold tabular-nums",
                          e.kind === "REFUND" && "text-accent",
                        )}
                      >
                        {e.kind === "REFUND" ? "+" : ""}
                        {money(e.mainMinor)}
                      </span>
                    </ExpenseEditor>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </ToneBlock>
  );
}

async function Goals({ overview, money }: { overview: BudgetOverview; money: Money }) {
  const t = await getTranslations("budget.goals");
  return (
    <ToneBlock
      tone="budget"
      icon={StarIcon}
      title={t("title")}
      titleId="budget-goals"
      aside={
        <GoalButton
          label={t("new")}
          initial={{ name: "", target: "", deadline: "" }}
          variant="ghost"
        />
      }
    >
      <div className={cn(BODY, "gap-0")}>
        {overview.goals.length === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}
        {overview.goals.map((goal) => {
          const p = goal.progress;
          return (
            <article
              key={goal.id}
              className="flex flex-col gap-4 border-t border-fg/8 py-4 first:border-t-0 first:pt-1"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-display text-lg font-semibold tracking-tight">{goal.name}</h3>
                  <p className="text-sm text-soft tabular-nums">
                    {p.target > 0
                      ? t("saved", { saved: money(p.saved), target: money(p.target) })
                      : t("noTarget")}
                  </p>
                </div>
                <GoalButton
                  label={t("edit")}
                  variant="ghost"
                  initial={{
                    id: goal.id,
                    name: goal.name,
                    target: p.target ? String(p.target / 100) : "",
                    deadline: goal.deadline ?? "",
                  }}
                />
              </div>
              {p.target > 0 ? (
                <LiquidTube
                  percent={p.ratio * 100}
                  tone="budget"
                  label={t("gauge", { name: goal.name })}
                  valueText={`${Math.round(p.ratio * 100)} %`}
                />
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted">
                  {p.ratio >= 1
                    ? t("reached")
                    : p.perMonth
                      ? t("perMonth", { amount: money(p.perMonth) })
                      : null}
                </p>
                <DepositButton goalId={goal.id} name={goal.name} />
              </div>
            </article>
          );
        })}
      </div>
    </ToneBlock>
  );
}

async function Subscriptions({ overview, money }: { overview: BudgetOverview; money: Money }) {
  const [t, locale] = await Promise.all([getTranslations("budget.subscriptions"), getLocale()]);
  return (
    <ToneBlock
      tone="budget"
      icon={RepeatIcon}
      title={t("title")}
      titleId="budget-subscriptions"
      aside={
        <span className="text-sm font-semibold text-module-budget tabular-nums">
          {t("monthly", { amount: money(overview.subscriptionsMonthly) })}
        </span>
      }
    >
      <div className={BODY}>
        {overview.subscriptions.length === 0 ? (
          <p className="text-sm text-muted">{t("empty")}</p>
        ) : null}
        <ul className="flex flex-col divide-y divide-border">
          {overview.subscriptions.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{s.name}</span>
                <span
                  className={cn(
                    "text-xs",
                    s.today ? "font-semibold text-module-budget" : "text-muted",
                  )}
                >
                  {s.today ? t("today") : t("day", { day: s.dayOfMonth })}
                </span>
              </span>
              <span className="font-display font-semibold tabular-nums">
                {formatMoney(s.amountMinor, s.currency, locale)}
              </span>
              <StopSubscription id={s.id} name={s.name} />
            </li>
          ))}
        </ul>
        {overview.recurring.map((r) => (
          <div key={r.key} className="flex flex-col gap-3 rounded-3xl bg-module-budget/8 p-4">
            <p className="text-sm text-soft">
              {t("recurring", { label: r.label, amount: money(r.amount), day: r.dayOfMonth })}
            </p>
            <div className="self-end">
              <AcceptRecurring label={r.label} amountMinor={r.amount} dayOfMonth={r.dayOfMonth} />
            </div>
          </div>
        ))}
        <div className="self-start">
          <SubscriptionButton currency={overview.mainCurrency} label={t("new")} />
        </div>
      </div>
    </ToneBlock>
  );
}
