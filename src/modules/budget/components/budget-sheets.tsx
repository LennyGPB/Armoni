"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type ReactNode } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import { BareInput } from "@/components/ui/bare-input";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { Sheet } from "@/components/ui/sheet";

import {
  addDeposit,
  addExpense,
  archiveGoal,
  deleteEnvelope,
  deleteExpense,
  saveEnvelope,
  saveGoal,
  saveSubscription,
  updateExpense,
} from "../actions";
import { BUDGET_CATEGORIES, type BudgetCategory, type BudgetPeriodKey } from "../types";

type Result = { ok: boolean };

/** Champ numérique « page blanche » (virgule acceptée). */
function AmountField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <BareInput
      id={id}
      label={label}
      placeholder="0"
      inputMode="decimal"
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/[^\d.,]/g, "").replace(",", "."))}
    />
  );
}

/** Saisie : libellé visible au-dessus d'un champ. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-soft">{label}</p>
      {children}
    </div>
  );
}

const DATE_INPUT =
  "h-11 self-start rounded-full border border-border bg-bg px-4 text-sm tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function useSave(onClose: () => void) {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  function run(action: () => Promise<Result>) {
    setError(false);
    start(async () => {
      const result = await action();
      if (!result.ok) {
        setError(true);
        return;
      }
      onClose();
      router.refresh();
    });
  }
  return { error, pending, run };
}

function ErrorLine({ show }: { show: boolean }) {
  const t = useTranslations("budget.sheet");
  return show ? (
    <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
      {t("error")}
    </p>
  ) : null;
}

// ─── Dépense ─────────────────────────────────────────────────

export type ExpenseDraft = {
  id?: string;
  kind: "EXPENSE" | "REFUND";
  amount: string;
  currency: string;
  category: BudgetCategory;
  label: string;
  date: string;
};

export function ExpenseSheet({
  open,
  onClose,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  initial: ExpenseDraft;
}) {
  const t = useTranslations("budget.sheet");
  const tCat = useTranslations("dump.categories");
  const tKind = useTranslations("dump.expenseKinds");
  const uid = useId();
  const [form, setForm] = useState(initial);
  const { error, pending, run } = useSave(onClose);
  const set = <K extends keyof ExpenseDraft>(key: K, value: ExpenseDraft[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const payload = () => ({
    kind: form.kind,
    amount: Number(form.amount),
    currency: form.currency,
    category: form.category,
    label: form.label,
    date: form.date,
  });
  const valid =
    Number(form.amount) > 0 && form.label.trim().length > 0 && /^[A-Za-z]{3}$/.test(form.currency);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial.id ? t("expenseEdit") : t("expenseCreate")}
      busy={pending}
      tall
      footer={
        <>
          {initial.id ? (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => run(() => deleteExpense(initial.id))}
            >
              {t("delete")}
            </Button>
          ) : null}
          <Button
            size="lg"
            loading={pending}
            disabled={!valid}
            onClick={() =>
              run(() => (initial.id ? updateExpense(initial.id, payload()) : addExpense(payload())))
            }
          >
            {t("save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-[1fr_6rem] items-end gap-4">
          <AmountField
            id={`${uid}-amount`}
            label={t("amount")}
            value={form.amount}
            onChange={(v) => set("amount", v)}
          />
          <BareInput
            id={`${uid}-currency`}
            label={t("currency")}
            value={form.currency}
            maxLength={3}
            onChange={(event) => set("currency", event.target.value.toUpperCase())}
          />
        </div>
        <BareInput
          id={`${uid}-label`}
          label={t("label")}
          placeholder={t("labelPlaceholder")}
          value={form.label}
          maxLength={120}
          onChange={(event) => set("label", event.target.value)}
        />
        <ChipGroup
          legend={t("category")}
          compact
          options={BUDGET_CATEGORIES.map((value) => ({ value, label: tCat(value) }))}
          value={[form.category]}
          onChange={(next) => {
            const picked = BUDGET_CATEGORIES.find((c) => c === next[0]);
            if (picked) set("category", picked);
          }}
        />
        <ChipGroup
          legend={t("kind")}
          compact
          options={(["EXPENSE", "REFUND"] as const).map((value) => ({
            value,
            label: tKind(value),
          }))}
          value={[form.kind]}
          onChange={(next) => {
            if (next[0] === "EXPENSE" || next[0] === "REFUND") set("kind", next[0]);
          }}
        />
        <Field label={t("date")}>
          <input
            type="date"
            aria-label={t("date")}
            value={form.date}
            onChange={(e) => set("date", e.target.value)}
            className={DATE_INPUT}
          />
        </Field>
        <ErrorLine show={error} />
      </div>
    </Sheet>
  );
}

/** Ligne de dépense cliquable (ouvre l'édition) ou bouton flottant d'ajout. */
export function ExpenseEditor({ draft, children }: { draft: ExpenseDraft; children: ReactNode }) {
  const t = useTranslations("budget.expenses");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={t("edit", { label: draft.label })}
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3.5 py-3 text-left outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {children}
      </button>
      {open ? <ExpenseSheet open onClose={() => setOpen(false)} initial={draft} /> : null}
    </>
  );
}

export function AddExpenseButton({ currency, today }: { currency: string; today: string }) {
  const t = useTranslations("budget.expenses");
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-5 md:bottom-8">
        <AddActionButton
          label={t("add")}
          onClick={() => setOpen(true)}
          glass
          size="sm"
          className="pointer-events-auto shadow-xl"
        />
      </div>
      {open ? (
        <ExpenseSheet
          open
          onClose={() => setOpen(false)}
          initial={{
            kind: "EXPENSE",
            amount: "",
            currency,
            category: "other",
            label: "",
            date: today,
          }}
        />
      ) : null}
    </>
  );
}

// ─── Enveloppe ───────────────────────────────────────────────

export function EnvelopeButton({
  label,
  initial,
}: {
  label: string;
  initial: {
    id?: string;
    period: BudgetPeriodKey;
    category: BudgetCategory | null;
    amount: string;
  };
}) {
  const t = useTranslations("budget.sheet");
  const tPeriod = useTranslations("budget.period");
  const tCat = useTranslations("dump.categories");
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initial);
  const { error, pending, run } = useSave(() => setOpen(false));
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("envelopeTitle")}
        busy={pending}
        footer={
          <>
            {initial.id ? (
              <Button
                variant="ghost"
                disabled={pending}
                onClick={() => run(() => deleteEnvelope(initial.id))}
              >
                {t("delete")}
              </Button>
            ) : null}
            <Button
              size="lg"
              loading={pending}
              disabled={!(Number(form.amount) > 0)}
              onClick={() =>
                run(() =>
                  saveEnvelope({
                    period: form.period,
                    category: form.category,
                    amount: Number(form.amount),
                  }),
                )
              }
            >
              {t("save")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-6">
          <AmountField
            id={`${uid}-amount`}
            label={t("amount")}
            value={form.amount}
            onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
          />
          <ChipGroup
            legend={t("envelopePeriod")}
            compact
            options={(["WEEK", "MONTH"] as const).map((value) => ({
              value,
              label: tPeriod(value),
            }))}
            value={[form.period]}
            onChange={(next) => {
              if (next[0] === "WEEK" || next[0] === "MONTH")
                setForm((f) => ({ ...f, period: next[0] as BudgetPeriodKey }));
            }}
          />
          <ChipGroup
            legend={t("envelopeCategory")}
            compact
            options={[
              { value: "all", label: t("all") },
              ...BUDGET_CATEGORIES.map((value) => ({ value, label: tCat(value) })),
            ]}
            value={[form.category ?? "all"]}
            onChange={(next) => {
              if (!next[0]) return;
              setForm((f) => ({
                ...f,
                category: BUDGET_CATEGORIES.find((c) => c === next[0]) ?? null,
              }));
            }}
          />
          <ErrorLine show={error} />
        </div>
      </Sheet>
    </>
  );
}

// ─── Abonnement ──────────────────────────────────────────────

export function SubscriptionButton({ currency, label }: { currency: string; label: string }) {
  const t = useTranslations("budget.sheet");
  const tCat = useTranslations("dump.categories");
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    amount: "",
    currency,
    dayOfMonth: "1",
    category: "subscriptions" as BudgetCategory,
  });
  const { error, pending, run } = useSave(() => setOpen(false));
  const day = Number(form.dayOfMonth);
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("subscriptionTitle")}
        busy={pending}
        tall
        footer={
          <Button
            size="lg"
            loading={pending}
            disabled={!form.name.trim() || !(Number(form.amount) > 0) || !(day >= 1 && day <= 31)}
            onClick={() =>
              run(() =>
                saveSubscription(null, {
                  name: form.name,
                  amount: Number(form.amount),
                  currency: form.currency,
                  dayOfMonth: day,
                  category: form.category,
                }),
              )
            }
          >
            {t("save")}
          </Button>
        }
      >
        <div className="flex flex-col gap-6">
          <BareInput
            id={`${uid}-name`}
            label={t("name")}
            placeholder={t("namePlaceholder")}
            value={form.name}
            maxLength={80}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <div className="grid grid-cols-[1fr_6rem] items-end gap-4">
            <AmountField
              id={`${uid}-amount`}
              label={t("amount")}
              value={form.amount}
              onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
            />
            <BareInput
              id={`${uid}-currency`}
              label={t("currency")}
              value={form.currency}
              maxLength={3}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
            />
          </div>
          <BareInput
            id={`${uid}-day`}
            label={t("day")}
            placeholder={t("day")}
            inputMode="numeric"
            value={form.dayOfMonth}
            onChange={(e) =>
              setForm((f) => ({ ...f, dayOfMonth: e.target.value.replace(/\D/g, "").slice(0, 2) }))
            }
          />
          <ChipGroup
            legend={t("category")}
            compact
            options={BUDGET_CATEGORIES.map((value) => ({ value, label: tCat(value) }))}
            value={[form.category]}
            onChange={(next) => {
              const picked = BUDGET_CATEGORIES.find((c) => c === next[0]);
              if (picked) setForm((f) => ({ ...f, category: picked }));
            }}
          />
          <ErrorLine show={error} />
        </div>
      </Sheet>
    </>
  );
}

// ─── Objectif d'épargne ──────────────────────────────────────

export function GoalButton({
  label,
  initial,
  variant = "secondary",
}: {
  label: string;
  initial: { id?: string; name: string; target: string; deadline: string };
  variant?: "secondary" | "ghost";
}) {
  const t = useTranslations("budget.sheet");
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initial);
  const { error, pending, run } = useSave(() => setOpen(false));
  return (
    <>
      <Button variant={variant} size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("goalTitle")}
        busy={pending}
        footer={
          <>
            {initial.id ? (
              <Button
                variant="ghost"
                disabled={pending}
                onClick={() => run(() => archiveGoal(initial.id))}
              >
                {t("archive")}
              </Button>
            ) : null}
            <Button
              size="lg"
              loading={pending}
              disabled={!form.name.trim() || !(Number(form.target) > 0)}
              onClick={() =>
                run(() =>
                  saveGoal(initial.id ?? null, {
                    name: form.name,
                    target: Number(form.target),
                    deadline: form.deadline || null,
                  }),
                )
              }
            >
              {t("save")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-6">
          <BareInput
            id={`${uid}-name`}
            label={t("name")}
            placeholder={t("goalNamePlaceholder")}
            value={form.name}
            maxLength={80}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <AmountField
            id={`${uid}-target`}
            label={t("target")}
            value={form.target}
            onChange={(v) => setForm((f) => ({ ...f, target: v }))}
          />
          <Field label={t("deadline")}>
            <input
              type="date"
              aria-label={t("deadline")}
              value={form.deadline}
              onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
              className={DATE_INPUT}
            />
          </Field>
          <ErrorLine show={error} />
        </div>
      </Sheet>
    </>
  );
}

export function DepositButton({ goalId, name }: { goalId: string; name: string }) {
  const t = useTranslations("budget.goals");
  const tSheet = useTranslations("budget.sheet");
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const { error, pending, run } = useSave(() => {
    setOpen(false);
    setAmount("");
  });
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        {t("deposit")}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={name}
        busy={pending}
        footer={
          <Button
            size="lg"
            loading={pending}
            disabled={!(Number(amount) > 0)}
            onClick={() => run(() => addDeposit(goalId, Number(amount)))}
          >
            {tSheet("save")}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <AmountField
            id={`${uid}-amount`}
            label={t("depositAmount")}
            value={amount}
            onChange={setAmount}
          />
          <ErrorLine show={error} />
        </div>
      </Sheet>
    </>
  );
}
