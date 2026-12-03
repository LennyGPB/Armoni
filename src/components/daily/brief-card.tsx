import Link from "next/link";
import { Fragment, Suspense } from "react";
import { getFormatter, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { getOrCreateBrief } from "@/lib/daily/brief.server";
import type { UserClock } from "@/lib/daily/clock";
import { briefSegments, splitSentences, type BriefSegment } from "@/lib/daily/brief-text";
import type { BriefFacts } from "@/lib/daily/facts-schema";
import { cn } from "@/lib/utils";

import { BriefReadMarker } from "./brief-read-marker";
import { FreeDayPill } from "./free-day";

/**
 * Bloc brief : l'entité (ondes discrètes, ondule fort pendant la génération) et « Ton brief »,
 * puis le texte en grand, qui arrive en streaming, et les points à retenir en pastilles.
 */
export async function BriefCard({ clock }: { clock: UserClock }) {
  const t = await getTranslations("daily.brief");
  return (
    <Suspense
      fallback={
        <BriefShell>
          <BriefLoading label={t("label")} loading={t("loading")} />
        </BriefShell>
      }
    >
      <BriefBody clock={clock} label={t("label")} />
    </Suspense>
  );
}

/** Le brief (sans fond, posé sur la page) ; les points à retenir sont dessous. */
function BriefShell({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="brief-label" className="flex flex-col gap-5">
      {children}
    </section>
  );
}

async function BriefHeading({
  label,
  lively,
  meta,
}: {
  label: string;
  lively: boolean;
  meta?: string | null;
}) {
  const askLabel = (await getTranslations("brain"))("askTitle");
  return (
    <div className="flex items-center gap-3.5">
      {/* L'entité ouvre « Demande à ton cerveau ». */}
      <Link
        href="/brain"
        aria-label={askLabel}
        className="shrink-0 rounded-full transition-[scale] duration-200 outline-none hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent active:scale-95"
      >
        <FluidEntity size="sm" listening lively={lively} className="size-14" />
      </Link>
      <div className="flex flex-col gap-0.5">
        <h2
          id="brief-label"
          className="text-xs font-semibold tracking-[0.2em] text-accent uppercase"
        >
          {label}
        </h2>
        {meta ? <p className="text-xs text-muted tabular-nums">{meta}</p> : null}
      </div>
    </div>
  );
}

function BriefLoading({ label, loading }: { label: string; loading: string }) {
  return (
    <>
      <BriefHeading label={label} lively />
      <div role="status" aria-label={loading} className="flex flex-col gap-3 py-1">
        {["w-full", "w-11/12", "w-3/5"].map((width, index) => (
          <span
            key={width}
            aria-hidden
            className={cn(
              "h-5 animate-pulse rounded-full bg-fg/8 motion-reduce:animate-none",
              width,
              ["", "[animation-delay:150ms]", "[animation-delay:300ms]"][index],
            )}
          />
        ))}
      </div>
    </>
  );
}

/** Délais de la révélation phrase par phrase (la première, en titre, arrive tout de suite). */
const SENTENCE_DELAYS = [
  "[animation-delay:450ms]",
  "[animation-delay:900ms]",
  "[animation-delay:1350ms]",
  "[animation-delay:1800ms]",
];

async function BriefBody({ clock, label }: { clock: UserClock; label: string }) {
  const [brief, t, format] = await Promise.all([
    getOrCreateBrief(clock),
    getTranslations("daily.brief"),
    getFormatter(),
  ]);
  const text = brief.content?.text ?? (await fallbackText(brief.facts));
  const [headline = "", ...rest] = splitSentences(text);
  const readyAt = brief.generatedAt
    ? t("readyAt", {
        time: format.dateTime(brief.generatedAt, {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: clock.timeZone,
        }),
      })
    : null;

  return (
    <BriefShell>
      <BriefHeading label={label} lively meta={readyAt} />
      {/* Aucune tâche prévue : une pastille plutôt qu'une phrase. */}
      {brief.facts.tasks.length === 0 ? (
        <FreeDayPill label={t("freeDay")} className="self-start" />
      ) : null}
      <div className="flex flex-col gap-3">
        {/* Première phrase en titre ; la suite en texte courant, révélée phrase par phrase. */}
        <p className="animate-fade-in font-display text-[1.5rem] leading-[1.2] font-semibold tracking-tight text-fg motion-reduce:animate-none">
          <Sentence segments={briefSegments(headline, brief.facts)} />
        </p>
        {rest.length > 0 ? (
          <p className="text-[1.0625rem] leading-relaxed text-soft">
            {rest.map((sentence, index) => (
              <span
                key={index}
                className={cn(
                  "animate-fade-in [animation-fill-mode:backwards] motion-reduce:animate-none",
                  SENTENCE_DELAYS[Math.min(index, SENTENCE_DELAYS.length - 1)],
                )}
              >
                <Sentence segments={briefSegments(sentence, brief.facts)} />{" "}
              </span>
            ))}
          </p>
        ) : null}
      </div>
      {brief.id && !brief.readAt ? <BriefReadMarker briefId={brief.id} /> : null}
    </BriefShell>
  );
}

const LINK =
  "rounded-sm underline decoration-current/35 decoration-dotted decoration-2 underline-offset-4 transition-[text-decoration-color] outline-none hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

/**
 * Une phrase : les mots importants en gras (jamais coupés en fin de ligne), et les titres
 * reliés à leur livre (fiche) ou à leur tâche (ligne du programme, plus bas).
 */
function Sentence({ segments }: { segments: BriefSegment[] }) {
  return segments.map((segment, index) => {
    if (!segment.strong) return segment.text;
    const strong = (
      <strong className="font-semibold whitespace-nowrap text-fg">{segment.text}</strong>
    );
    if (segment.link?.kind === "book")
      return (
        <Link key={index} href={`/reading/${segment.link.id}`} className={LINK}>
          {strong}
        </Link>
      );
    if (segment.link?.kind === "task")
      return (
        <a key={index} href={`#task-${segment.link.id}`} className={LINK}>
          {strong}
        </a>
      );
    return <Fragment key={index}>{strong}</Fragment>;
  });
}

/** Texte de secours sans IA, construit uniquement à partir des faits. */
async function fallbackText(facts: BriefFacts): Promise<string> {
  const t = await getTranslations("daily.brief.fallback");
  // Aucune tâche : la pastille « Journée libre » le dit déjà.
  const todo = facts.tasks.filter((task) => !task.done).length;
  const parts = facts.tasks.length > 0 ? [t("tasks", { count: todo })] : [];
  if (facts.overdue.length > 0) parts.push(t("overdue", { count: facts.overdue.length }));
  const reading = facts.modules.find((section) => section.module === "READING")?.facts;
  if (
    reading &&
    typeof reading.currentBook === "string" &&
    typeof reading.progressPercent === "number"
  )
    parts.push(t("reading", { book: reading.currentBook, percent: reading.progressPercent }));
  return parts.length > 0 ? parts.join(" ") : t("calm");
}
