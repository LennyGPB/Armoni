"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import { BareInput } from "@/components/ui/bare-input";
import { Button } from "@/components/ui/button";
import { CheckIcon, ChevronDownIcon, StarIcon } from "@/components/ui/icons";
import { InfoGroup, InfoRow } from "@/components/ui/info-group";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { cn } from "@/lib/utils";

import { addBook, setRating, setReadingStatus, updateProgress } from "../actions";
import { READING_STATUSES, type ReadingStatusKey } from "../types";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  function run(action: () => Promise<{ ok: boolean }>) {
    start(async () => {
      await action();
      router.refresh();
    });
  }
  return [pending, run] as const;
}

/** Carte de progression : tube liquide, pourcentage, soirs restants, page atteinte. */
export function ProgressPanel(props: {
  bookId: string;
  title: string;
  pageCount: number | null;
  progress: number;
  progressPages: number | null;
  eveningsLeft: number | null;
  coverColor: string | null;
}) {
  const t = useTranslations("reading");
  const uid = useId();
  const [pending, run] = useRun();
  const [page, setPage] = useState(props.progressPages !== null ? String(props.progressPages) : "");
  const parsedPage = Number(page);
  const pageValid =
    page.trim() !== "" &&
    Number.isInteger(parsedPage) &&
    parsedPage >= 0 &&
    parsedPage !== props.progressPages;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="flex flex-col gap-5 rounded-[1.75rem] border border-border bg-surface/70 p-5 inset-shadow-glass backdrop-blur-md"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`${uid}-title`} className="text-sm text-soft">
          {t("detail.progress")}
        </h2>
        <span className="font-display text-3xl leading-none font-semibold text-module-read tabular-nums">
          {t("progress", { percent: props.progress })}
        </span>
      </div>
      <LiquidTube
        percent={props.progress}
        tone="read"
        color={props.coverColor}
        label={t("progressLabel", { title: props.title })}
        valueText={t("progress", { percent: props.progress })}
      />
      {props.eveningsLeft !== null ? (
        <p className="self-start rounded-full bg-module-read/12 px-3 py-1 text-sm text-soft">
          {t("eveningsLeft", { count: props.eveningsLeft })}
        </p>
      ) : null}
      <form
        className="flex items-end gap-3 border-t border-border pt-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pageValid)
            run(() => updateProgress({ bookId: props.bookId, page: parsedPage, percent: null }));
        }}
      >
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <div className="w-24">
            <BareInput
              id={`${uid}-page`}
              label={t("detail.pageInput")}
              placeholder={t("detail.pagePlaceholder")}
              inputMode="numeric"
              value={page}
              onChange={(event) => setPage(event.target.value.replace(/\D/g, ""))}
            />
          </div>
          {props.pageCount ? (
            <span className="truncate text-sm text-muted">
              {t("detail.ofPages", { count: props.pageCount })}
            </span>
          ) : null}
        </div>
        <Button type="submit" size="sm" disabled={!pageValid} loading={pending}>
          {t("detail.save")}
        </Button>
      </form>
    </section>
  );
}

/** Note (étoiles), dans une carte. */
export function RatingPanel(props: { bookId: string; rating: number | null }) {
  const t = useTranslations("reading");
  const [pending, run] = useRun();

  return (
    <InfoGroup>
      <InfoRow label={t("detail.rating")}>
        <div role="group" aria-label={t("detail.rating")} className="-my-2 -mr-2 flex">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = props.rating !== null && value <= props.rating;
            return (
              <button
                key={value}
                type="button"
                aria-label={t("detail.rateLabel", { count: value })}
                aria-pressed={props.rating === value}
                disabled={pending}
                onClick={() =>
                  run(() =>
                    setRating({
                      bookId: props.bookId,
                      rating: props.rating === value ? null : value,
                    }),
                  )
                }
                className="grid size-10 place-items-center rounded-full transition-[scale] duration-200 outline-none hover:scale-110 focus-visible:outline-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none"
              >
                <StarIcon
                  className={cn(
                    "size-6",
                    active ? "fill-module-read text-module-read" : "text-fg/25",
                  )}
                />
              </button>
            );
          })}
        </div>
      </InfoRow>
    </InfoGroup>
  );
}

/** Livre hors bibliothèque : gros bouton flottant en bas, au-dessus de la barre de navigation. */
export function AddToLibraryBar({ title, author }: { title: string; author: string | null }) {
  const t = useTranslations("reading");
  const [pending, run] = useRun();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-5 md:bottom-8">
      <AddActionButton
        label={t("detail.addToList")}
        loading={pending}
        className="pointer-events-auto w-full max-w-sm shadow-xl"
        onClick={() => run(() => addBook({ title, author, status: "TO_READ" }))}
      />
    </div>
  );
}

const STATUS_DOT: Record<ReadingStatusKey, string> = {
  TO_READ: "bg-fg/40",
  READING: "bg-accent",
  READ: "bg-module-read",
  ABANDONED: "bg-danger",
};

/**
 * Statut en haut de la fiche : la pastille ouvre un petit menu (À lire, En cours, Lu, Abandonné).
 * Clavier : flèches haut / bas, Entrée, Échap ; un clic à l'extérieur ferme.
 */
export function StatusMenu({ bookId, status }: { bookId: string; status: ReadingStatusKey }) {
  const t = useTranslations("reading");
  const uid = useId();
  const [pending, run] = useRun();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[READING_STATUSES.indexOf(status)]?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, status]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function choose(next: ReadingStatusKey) {
    close();
    if (next !== status) run(() => setReadingStatus({ bookId, status: next }));
  }

  function onKeyDown(event: KeyboardEvent) {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${uid}-menu`}
        aria-label={t("detail.changeStatus", { status: t(`statuses.${status}`) })}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-full border border-fg/12 bg-linear-to-br from-fg/12 via-fg/5 to-fg/2 pr-3 pl-4 text-sm font-medium inset-shadow-glass backdrop-blur-xl backdrop-saturate-150",
          "transition-[border-color,scale] duration-200 hover:border-fg/25 active:scale-95",
          "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          "motion-reduce:transition-none",
          pending && "animate-pulse motion-reduce:animate-none",
        )}
      >
        <span className={cn("size-2 rounded-full", STATUS_DOT[status])} />
        {t(`statuses.${status}`)}
        <ChevronDownIcon
          className={cn(
            "size-4 text-muted transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div
          id={`${uid}-menu`}
          role="menu"
          aria-label={t("detail.status")}
          onKeyDown={onKeyDown}
          className="absolute top-full right-0 z-30 mt-2 flex w-52 origin-top-right animate-pop flex-col gap-0.5 rounded-3xl border border-fg/12 bg-bg/80 p-1.5 shadow-xl inset-shadow-glass backdrop-blur-xl backdrop-saturate-150 motion-reduce:animate-none"
        >
          {READING_STATUSES.map((value, index) => {
            const checked = value === status;
            return (
              <button
                key={value}
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                onClick={() => choose(value)}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-full px-3.5 text-left text-sm font-medium transition-colors outline-none motion-reduce:transition-none",
                  "hover:bg-fg/6 focus-visible:bg-fg/8",
                  checked ? "text-fg" : "text-soft",
                )}
              >
                <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[value])} />
                <span className="flex-1">{t(`statuses.${value}`)}</span>
                {checked ? (
                  <span className="relative grid size-6 place-items-center text-on-accent">
                    <span
                      aria-hidden
                      className="absolute inset-0 animate-blob rounded-blob bg-accent motion-reduce:animate-none"
                    />
                    <CheckIcon className="relative size-3.5" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
