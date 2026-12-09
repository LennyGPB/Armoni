"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, useTransition, type ReactNode } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import { BareInput } from "@/components/ui/bare-input";
import { BareTextarea } from "@/components/ui/bare-textarea";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import {
  CheckIcon,
  ChevronDownIcon,
  PencilIcon,
  SparkIcon,
  SunIcon,
  TrashIcon,
} from "@/components/ui/icons";
import { BLOCK_TONES, LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/modules/budget/money";

import {
  addBookingAction,
  addMoment,
  chooseDestination,
  deleteBooking,
  deleteTrip,
  findDestinations,
  freeTimeAction,
  itineraryAction,
  journalAction,
  linkSavings,
  preparationAction,
  toggleCheck,
  updateTrip,
} from "../actions";
import { BOOKING_KINDS, PACKING_CATEGORIES, type CheckItem, type DestinationIdea } from "../types";

const DATE_INPUT =
  "h-11 rounded-full border border-border bg-bg px-4 text-sm tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Bloc repliable (réglages, ajout) dans la D.A. des blocs : bordure seule, goutte + titre. */
const DETAILS = cn("group/details rounded-4xl border px-5 py-4", BLOCK_TONES.trip.border);
const SUMMARY = cn(
  "flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl text-sm font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent [&::-webkit-details-marker]:hidden",
  BLOCK_TONES.trip.text,
);

function SummaryLabel({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn("size-2 shrink-0 rotate-45 rounded-drop", BLOCK_TONES.trip.drop)}
        />
        {children}
      </span>
      <ChevronDownIcon
        aria-hidden
        className="size-4 transition-transform group-open/details:rotate-180 motion-reduce:transition-none"
      />
    </>
  );
}

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  function run(action: () => Promise<{ ok: boolean }>, onDone?: () => void) {
    setFailed(false);
    start(async () => {
      const result = await action();
      if (!result.ok) setFailed(true);
      else onDone?.();
      router.refresh();
    });
  }
  return { pending, failed, run };
}

function Working({ text }: { text: string }) {
  return (
    <div
      role="status"
      className={cn("flex items-center gap-5 rounded-4xl border p-6", BLOCK_TONES.trip.border)}
    >
      <FluidEntity size="md" listening lively className="shrink-0" />
      <p className="font-display text-lg font-semibold tracking-tight text-soft">{text}</p>
    </div>
  );
}

function Failed({ show, text }: { show: boolean; text: string }) {
  return show ? (
    <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
      {text}
    </p>
  ) : null;
}

// ─── Assistant « trouver une destination » ───────────────────

export function DestinationAssistant({ currency }: { currency: string }) {
  const t = useTranslations("travel.assistant");
  const locale = useLocale();
  const router = useRouter();
  const uid = useId();
  const [form, setForm] = useState({ days: "5", month: "", budget: "", wishes: "", from: "" });
  const [ideas, setIdeas] = useState<DestinationIdea[] | null>(null);
  const [pending, start] = useTransition();
  const [choosing, startChoosing] = useTransition();
  const money = (value: number) => formatMoney(Math.round(value * 100), currency, locale);

  function search() {
    start(async () =>
      setIdeas(
        await findDestinations({
          days: Number(form.days),
          month: form.month.trim() || "—",
          budget: Number(form.budget) > 0 ? Number(form.budget) : null,
          wishes: form.wishes.trim(),
          from: form.from.trim() || null,
        }),
      ),
    );
  }

  if (pending) return <Working text={t("searching")} />;

  if (ideas && ideas.length > 0)
    return (
      <div className="flex flex-col gap-4">
        {/* Les propositions, reliées par un col liquide. */}
        <div className="flex flex-col">
          <LinkedBlocks>
            {ideas.map((idea, index) => (
              <article
                key={idea.destination}
                className={cn(
                  "flex animate-rise flex-col gap-3 rounded-4xl border p-5 [animation-fill-mode:backwards] motion-reduce:animate-none",
                  BLOCK_TONES.trip.border,
                  ["", "[animation-delay:100ms]", "[animation-delay:200ms]"][index],
                )}
              >
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-display text-2xl font-semibold tracking-tight">
                    {idea.destination}
                  </h2>
                  <p className="text-sm text-muted">{idea.country}</p>
                </div>
                <p className="leading-relaxed text-soft">{idea.reason}</p>
                <ul className="flex flex-wrap gap-2">
                  {idea.highlights.map((h) => (
                    <li
                      key={h}
                      className="rounded-full bg-module-trip/12 px-3 py-1 text-sm text-module-trip"
                    >
                      {h}
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-soft">{t("bestPeriod", { period: idea.bestPeriod })}</p>
                <p className="text-sm font-medium tabular-nums">
                  {t("estimate", { min: money(idea.budgetMin), max: money(idea.budgetMax) })}
                </p>
                <p className="text-xs text-muted">{t("estimateHint")}</p>
                <Button
                  className="self-start"
                  loading={choosing}
                  onClick={() =>
                    startChoosing(async () => {
                      const result = await chooseDestination({
                        ...idea,
                        period: form.month.trim() || null,
                      });
                      if (result.ok && result.id) router.push(`/travel/${result.id}`);
                    })
                  }
                >
                  {t("choose", { name: idea.destination })}
                </Button>
              </article>
            ))}
          </LinkedBlocks>
        </div>
        <Button variant="ghost" className="self-start" onClick={() => setIdeas(null)}>
          {t("again")}
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-7">
      <ChipGroup
        legend={t("days")}
        compact
        options={["3", "5", "7", "10", "14"].map((value) => ({
          value,
          label: t("daysOption", { count: Number(value) }),
        }))}
        value={[form.days]}
        onChange={(next) => next[0] && setForm((f) => ({ ...f, days: next[0] }))}
      />
      <BareInput
        id={`${uid}-month`}
        label={t("month")}
        placeholder={t("monthPlaceholder")}
        value={form.month}
        maxLength={40}
        onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))}
      />
      <BareInput
        id={`${uid}-budget`}
        label={t("budget")}
        placeholder={t("budget")}
        inputMode="decimal"
        value={form.budget}
        onChange={(e) =>
          setForm((f) => ({
            ...f,
            budget: e.target.value.replace(/[^\d.,]/g, "").replace(",", "."),
          }))
        }
      />
      <BareTextarea
        id={`${uid}-wishes`}
        label={t("wishes")}
        placeholder={t("wishesPlaceholder")}
        rows={2}
        maxLength={300}
        value={form.wishes}
        onChange={(e) => setForm((f) => ({ ...f, wishes: e.target.value }))}
      />
      <BareInput
        id={`${uid}-from`}
        label={t("from")}
        placeholder={t("fromPlaceholder")}
        value={form.from}
        maxLength={80}
        onChange={(e) => setForm((f) => ({ ...f, from: e.target.value }))}
      />
      {ideas && ideas.length === 0 ? <Failed show text={t("failed")} /> : null}
      <AddActionButton label={t("search")} onClick={search} />
    </div>
  );
}

// ─── Dates et budget ─────────────────────────────────────────

export function TripSettings({
  tripId,
  startDate,
  endDate,
  budget,
}: {
  tripId: string;
  startDate: string | null;
  endDate: string | null;
  budget: number | null;
}) {
  const t = useTranslations("travel.trip");
  const uid = useId();
  const router = useRouter();
  const [form, setForm] = useState({
    start: startDate ?? "",
    end: endDate ?? "",
    budget: budget ? String(budget) : "",
  });
  const { pending, run } = useRun();
  return (
    <details className={DETAILS}>
      <summary className={SUMMARY}>
        <SummaryLabel>{t("settings")}</SummaryLabel>
      </summary>
      <div className="mt-5 flex flex-col gap-5">
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-2 text-sm text-soft">
            {t("start")}
            <input
              type="date"
              value={form.start}
              onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))}
              className={DATE_INPUT}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-soft">
            {t("end")}
            <input
              type="date"
              value={form.end}
              min={form.start || undefined}
              onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
              className={DATE_INPUT}
            />
          </label>
        </div>
        <BareInput
          id={`${uid}-budget`}
          label={t("budget")}
          placeholder={t("budget")}
          inputMode="decimal"
          value={form.budget}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              budget: e.target.value.replace(/[^\d.,]/g, "").replace(",", "."),
            }))
          }
        />
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            variant="ghost"
            onClick={() =>
              run(
                () => deleteTrip(tripId),
                () => router.push("/travel"),
              )
            }
          >
            {t("delete")}
          </Button>
          <Button
            loading={pending}
            onClick={() =>
              run(() =>
                updateTrip(tripId, {
                  startDate: form.start || null,
                  endDate: form.end || null,
                  budget: Number(form.budget) > 0 ? Number(form.budget) : null,
                }),
              )
            }
          >
            {t("save")}
          </Button>
        </div>
      </div>
    </details>
  );
}

/** Onglets du voyage (puces reliées), dans l'URL. */
export function TripTabs({ tripId, tab }: { tripId: string; tab: string }) {
  const t = useTranslations("travel.trip.tabs");
  const router = useRouter();
  const tabs = ["itinerary", "prep", "bookings", "budget", "journal"] as const;
  return (
    <ChipGroup
      legend={t("legend")}
      hideLegend
      compact
      options={tabs.map((value) => ({ value, label: t(value) }))}
      value={[tab]}
      onChange={(next) =>
        next[0] && router.replace(`/travel/${tripId}?tab=${next[0]}`, { scroll: false })
      }
    />
  );
}

// ─── Itinéraire ──────────────────────────────────────────────

export function ItineraryControls({
  tripId,
  hasItinerary,
}: {
  tripId: string;
  hasItinerary: boolean;
}) {
  const t = useTranslations("travel.itinerary");
  const uid = useId();
  const [text, setText] = useState("");
  const { pending, failed, run } = useRun();
  if (pending) return <Working text={t("working")} />;
  if (!hasItinerary)
    return (
      <div className="flex flex-col gap-3">
        <Failed show={failed} text={t("failed")} />
        <AddActionButton
          label={t("create")}
          onClick={() => run(() => itineraryAction(tripId, null))}
        />
      </div>
    );
  return (
    <ToneBlock tone="trip" icon={PencilIcon} title={t("change")}>
      <div className="mt-2 flex flex-col gap-4 pb-3">
        <p className="text-sm text-muted">{t("changeHint")}</p>
        <BareTextarea
          id={`${uid}-change`}
          label={t("change")}
          placeholder={t("changeHint")}
          rows={2}
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Failed show={failed} text={t("failed")} />
        <Button
          className="self-end"
          disabled={!text.trim()}
          onClick={() =>
            run(
              () => itineraryAction(tripId, text.trim()),
              () => setText(""),
            )
          }
        >
          {t("apply")}
        </Button>
      </div>
    </ToneBlock>
  );
}

/** « J'ai X h devant moi, je fais quoi ? » (pendant le voyage). */
export function FreeTime({ tripId }: { tripId: string }) {
  const t = useTranslations("travel.itinerary");
  const [hours, setHours] = useState("2");
  const [idea, setIdea] = useState<string | null | undefined>(undefined);
  const [pending, start] = useTransition();
  return (
    <ToneBlock tone="trip" icon={SunIcon} title={t("free")}>
      <div className="mt-3 flex flex-col gap-4 pb-3">
        <ChipGroup
          legend={t("free")}
          hideLegend
          compact
          options={["1", "2", "3", "4"].map((value) => ({
            value,
            label: t("hours", { count: Number(value) }),
          }))}
          value={[hours]}
          onChange={(next) => next[0] && setHours(next[0])}
        />
        {pending ? (
          <p role="status" className="text-sm text-soft">
            {t("freeLoading")}
          </p>
        ) : idea ? (
          <p className="animate-rise font-display text-lg leading-snug motion-reduce:animate-none">
            {idea}
          </p>
        ) : idea === null ? (
          <p className="text-sm text-muted">{t("freeFailed")}</p>
        ) : null}
        <Button
          className="self-start"
          onClick={() => start(async () => setIdea(await freeTimeAction(tripId, Number(hours))))}
        >
          <SparkIcon />
          {t("free")}
        </Button>
      </div>
    </ToneBlock>
  );
}

// ─── Préparation ─────────────────────────────────────────────

export function PreparationButton({ tripId, label }: { tripId: string; label: string }) {
  const t = useTranslations("travel.prep");
  const { pending, failed, run } = useRun();
  if (pending) return <Working text={t("working")} />;
  return (
    <div className="flex flex-col gap-3">
      <Failed show={failed} text={t("failed")} />
      <AddActionButton label={label} onClick={() => run(() => preparationAction(tripId))} />
    </div>
  );
}

export function CheckList({
  tripId,
  list,
  items,
  grouped = false,
}: {
  tripId: string;
  list: "packing" | "papers";
  items: CheckItem[];
  grouped?: boolean;
}) {
  const t = useTranslations("travel.prep.categories");
  const router = useRouter();
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const [, start] = useTransition();
  const view = items.map((i) => ({ ...i, checked: local[i.id] ?? i.checked }));
  function toggle(item: CheckItem) {
    setLocal((c) => ({ ...c, [item.id]: !(c[item.id] ?? item.checked) }));
    start(async () => {
      await toggleCheck(tripId, list, item.id);
      router.refresh();
    });
  }
  const render = (lines: typeof view): ReactNode => (
    <ul className="flex flex-col divide-y divide-border">
      {lines.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-pressed={item.checked}
            onClick={() => toggle(item)}
            className="group flex w-full items-center gap-3 py-2.5 text-left outline-none focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span
              aria-hidden
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border transition-colors motion-reduce:transition-none",
                item.checked
                  ? "border-transparent bg-module-trip text-on-accent"
                  : "border-border bg-fg/4 group-hover:border-module-trip/40",
              )}
            >
              {item.checked ? (
                <CheckIcon className="size-4 animate-pop motion-reduce:animate-none" />
              ) : null}
            </span>
            <span className={cn("flex-1", item.checked && "text-muted line-through")}>
              {item.label}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
  if (!grouped) return render(view);
  return (
    <div className="flex flex-col gap-4">
      {PACKING_CATEGORIES.map((category) => {
        const lines = view.filter((i) => i.category === category);
        return lines.length ? (
          <div key={category} className="flex flex-col gap-1">
            <h3 className="text-xs font-semibold tracking-[0.2em] text-module-trip uppercase">
              {t(category)}
            </h3>
            {render(lines)}
          </div>
        ) : null;
      })}
    </div>
  );
}

// ─── Réservations ────────────────────────────────────────────

export function BookingForm({ tripId }: { tripId: string }) {
  const t = useTranslations("travel.bookings");
  const tKind = useTranslations("dump.bookingKinds");
  const uid = useId();
  const [form, setForm] = useState({
    kind: "FLIGHT",
    title: "",
    date: "",
    time: "",
    reference: "",
  });
  const { pending, run } = useRun();
  return (
    <details className={DETAILS}>
      <summary className={SUMMARY}>
        <SummaryLabel>{t("add")}</SummaryLabel>
      </summary>
      <div className="mt-5 flex flex-col gap-5">
        <BareInput
          id={`${uid}-title`}
          label={t("title")}
          placeholder={t("titlePlaceholder")}
          value={form.title}
          maxLength={120}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        />
        <ChipGroup
          legend={t("kind")}
          compact
          options={BOOKING_KINDS.map((value) => ({ value, label: tKind(value) }))}
          value={[form.kind]}
          onChange={(next) => next[0] && setForm((f) => ({ ...f, kind: next[0] }))}
        />
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-2 text-sm text-soft">
            {t("date")}
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className={DATE_INPUT}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-soft">
            {t("time")}
            <input
              type="time"
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
              className={DATE_INPUT}
            />
          </label>
        </div>
        <BareInput
          id={`${uid}-ref`}
          label={t("reference")}
          placeholder={t("reference")}
          value={form.reference}
          maxLength={60}
          onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
        />
        <Button
          className="self-end"
          loading={pending}
          disabled={!form.title.trim()}
          onClick={() =>
            run(
              () =>
                addBookingAction(tripId, {
                  kind: form.kind,
                  title: form.title,
                  date: form.date || null,
                  time: form.time || null,
                  reference: form.reference || null,
                }),
              () => setForm({ kind: "FLIGHT", title: "", date: "", time: "", reference: "" }),
            )
          }
        >
          {t("save")}
        </Button>
      </div>
    </details>
  );
}

export function DeleteBooking({
  tripId,
  bookingId,
  title,
}: {
  tripId: string;
  bookingId: string;
  title: string;
}) {
  const t = useTranslations("travel.bookings");
  const { pending, run } = useRun();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("delete", { title })}
      disabled={pending}
      onClick={() => run(() => deleteBooking(tripId, bookingId))}
    >
      <TrashIcon />
    </Button>
  );
}

// ─── Budget et carnet ────────────────────────────────────────

export function LinkSavings({ tripId }: { tripId: string }) {
  const t = useTranslations("travel.budget");
  const { pending, run } = useRun();
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      onClick={() => run(() => linkSavings(tripId))}
    >
      {t("link")}
    </Button>
  );
}

export function JournalControls({
  tripId,
  liked,
  startDate,
  endDate,
  budget,
}: {
  tripId: string;
  liked: string | null;
  startDate: string | null;
  endDate: string | null;
  budget: number | null;
}) {
  const t = useTranslations("travel.journal");
  const uid = useId();
  const [moment, setMoment] = useState("");
  const [likes, setLikes] = useState(liked ?? "");
  const journal = useRun();
  const moments = useRun();
  const save = useRun();
  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (moment.trim())
            moments.run(
              () => addMoment(tripId, moment.trim()),
              () => setMoment(""),
            );
        }}
      >
        <div className="flex-1">
          <BareInput
            id={`${uid}-moment`}
            label={t("add")}
            placeholder={t("placeholder")}
            value={moment}
            maxLength={500}
            onChange={(e) => setMoment(e.target.value)}
          />
        </div>
        <Button type="submit" size="sm" loading={moments.pending} disabled={!moment.trim()}>
          {t("add")}
        </Button>
      </form>
      {journal.pending ? (
        <Working text={t("working")} />
      ) : (
        <>
          <Failed show={journal.failed} text={t("failed")} />
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => journal.run(() => journalAction(tripId))}
          >
            <SparkIcon />
            {t("generate")}
          </Button>
        </>
      )}
      <div className="flex flex-col gap-2">
        <BareTextarea
          id={`${uid}-liked`}
          label={t("liked")}
          placeholder={t("likedPlaceholder")}
          rows={2}
          maxLength={500}
          value={likes}
          onChange={(e) => setLikes(e.target.value)}
        />
        <p className="text-xs text-muted">{t("likedHint")}</p>
        <Button
          size="sm"
          className="self-end"
          loading={save.pending}
          onClick={() =>
            save.run(() =>
              updateTrip(tripId, { startDate, endDate, budget, liked: likes.trim() || null }),
            )
          }
        >
          {t("save")}
        </Button>
      </div>
    </div>
  );
}
