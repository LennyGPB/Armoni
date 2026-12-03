"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { AddActionButton } from "@/components/ui/add-action-button";
import { BlobPlus } from "@/components/ui/blob-plus";
import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon, CloseIcon, SparkIcon } from "@/components/ui/icons";
import { MediaPill } from "@/components/ui/media-pill";
import { SECTION_ACTION, SectionHeader } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { SnapCarousel } from "@/components/ui/snap-carousel";
import { cn } from "@/lib/utils";

import { answerRecommendation, ensureRecommendations, refreshRecommendations } from "../actions";
import type { RecommendationView } from "../queries";
import { RECOMMENDATION_CATEGORIES, type RecommendationCategoryKey } from "../types";
import { AmbientCover, BookCover } from "./book-cover";

type Answer = "add" | "already_read" | "dismiss";
type Filter = "ALL" | RecommendationCategoryKey;

/**
 * « Pour toi » : filtre par catégorie (puces), rangée de grandes cartes-couvertures,
 * et une fiche en bas d'écran pour lire la raison et répondre en un tap.
 * Moins de 3 recos actives à l'ouverture → un nouveau lot est généré automatiquement.
 */
export function RecoSection({
  recos,
  needsMore,
}: {
  recos: RecommendationView[];
  needsMore: boolean;
}) {
  const t = useTranslations("reading.recos");
  const router = useRouter();
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [loading, startLoading] = useTransition();
  const [, startAnswer] = useTransition();
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [opened, setOpened] = useState<RecommendationView | null>(null);
  const autoStarted = useRef(false);

  function load(run: () => Promise<{ ok: boolean }>) {
    setFailed(false);
    startLoading(async () => {
      const result = await run();
      if (!result.ok) setFailed(true);
      router.refresh();
    });
  }

  // Une seule fois (le Strict Mode rejoue les effets en dev : un lot de recos coûte).
  useEffect(() => {
    if (needsMore && !autoStarted.current) {
      autoStarted.current = true;
      load(ensureRecommendations);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsMore]);

  function answer(reco: RecommendationView, action: Answer) {
    setOpened(null);
    setHidden((current) => new Set(current).add(reco.id));
    startAnswer(async () => {
      await answerRecommendation({ recoId: reco.id, action });
      router.refresh();
    });
  }

  const visible = recos.filter((reco) => !hidden.has(reco.id));
  const categories = RECOMMENDATION_CATEGORIES.filter((key) =>
    visible.some((reco) => reco.category === key),
  );
  const active: Filter = filter !== "ALL" && categories.includes(filter) ? filter : "ALL";
  const shown = active === "ALL" ? visible : visible.filter((reco) => reco.category === active);

  return (
    <section aria-labelledby="reading-recos" className="flex flex-col gap-5">
      <SectionHeader
        id="reading-recos"
        title={t("title")}
        action={
          <button
            type="button"
            disabled={loading}
            onClick={() => load(refreshRecommendations)}
            className={SECTION_ACTION}
          >
            <SparkIcon className={cn(loading && "animate-pulse motion-reduce:animate-none")} />
            {loading ? t("refreshing") : t("refresh")}
          </button>
        }
      />

      {failed ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("failed")}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <div
          role={loading ? "status" : undefined}
          className="flex items-center gap-5 rounded-4xl border border-border bg-surface/70 p-6 inset-shadow-glass"
        >
          <FluidEntity size="md" lively={loading} className="shrink-0" />
          <p className="font-display text-lg leading-snug font-semibold tracking-tight text-soft">
            {loading ? t("loading") : t("empty")}
          </p>
        </div>
      ) : (
        <>
          {categories.length > 1 ? (
            <ChipGroup
              legend={t("categoryLegend")}
              hideLegend
              compact
              options={[
                { value: "ALL", label: t("all") },
                ...categories.map((key) => ({ value: key, label: t(`short.${key}`) })),
              ]}
              value={[active]}
              onChange={(next) => {
                const picked = next[0];
                if (picked === "ALL") setFilter("ALL");
                else {
                  const key = categories.find((category) => category === picked);
                  if (key) setFilter(key);
                }
              }}
            />
          ) : null}

          <SnapCarousel key={active} label={t("title")} itemClassName="w-56">
            {shown.map((reco, index) => (
              <RecoCard
                key={reco.id}
                reco={reco}
                index={index}
                onOpen={() => setOpened(reco)}
                onAdd={() => answer(reco, "add")}
              />
            ))}
          </SnapCarousel>
        </>
      )}

      <Sheet
        open={opened !== null}
        onClose={() => setOpened(null)}
        title={opened ? t(`categories.${opened.category}`) : ""}
        footer={
          opened ? (
            <>
              <Button variant="secondary" onClick={() => answer(opened, "already_read")}>
                {t("alreadyRead")}
              </Button>
              <AddActionButton label={t("addToList")} onClick={() => answer(opened, "add")} />
            </>
          ) : null
        }
      >
        {opened ? <RecoDetail reco={opened} onDismiss={() => answer(opened, "dismiss")} /> : null}
      </Sheet>
    </section>
  );
}

const RISE_DELAYS = [
  "",
  "[animation-delay:60ms]",
  "[animation-delay:120ms]",
  "[animation-delay:180ms]",
];

/** Carte-couverture : fond d'ambiance, couverture nette, titre ; le « + » ajoute sans ouvrir. */
function RecoCard({
  reco,
  index,
  onOpen,
  onAdd,
}: {
  reco: RecommendationView;
  index: number;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const t = useTranslations("reading.recos");
  return (
    <article
      className={cn(
        "flex animate-rise flex-col gap-3 [animation-fill-mode:backwards] motion-reduce:animate-none",
        RISE_DELAYS[Math.min(index, RISE_DELAYS.length - 1)],
      )}
    >
      <div className="group relative isolate flex h-[23rem] flex-col overflow-hidden rounded-[1.75rem] p-4 text-on-media">
        <AmbientCover src={reco.book.coverUrl} />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-b from-scrim/10 via-scrim/20 to-scrim/80"
        />
        <div className="flex items-start justify-between gap-2">
          <MediaPill>{t(`short.${reco.category}`)}</MediaPill>
          <button
            type="button"
            aria-label={t("addTitle", { title: reco.book.title })}
            onClick={onAdd}
            className="group/add relative z-10 -mt-1 -mr-1 rounded-full transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-media active:scale-90 motion-reduce:transition-none"
          >
            <BlobPlus className="size-10 group-hover/add:rotate-90" />
          </button>
        </div>
        <BookCover
          src={reco.book.coverUrl}
          title={reco.book.title}
          sizes="144px"
          className="mx-auto mt-3 w-36 shadow-2xl transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none"
        />
        <div className="mt-auto flex flex-col gap-0.5 pt-3">
          <h3 className="line-clamp-2 font-display text-lg leading-tight font-semibold tracking-tight">
            {/* Toute la carte ouvre la fiche (le « + » reste au-dessus). */}
            <button
              type="button"
              onClick={onOpen}
              className="text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-on-media"
            >
              {reco.book.title}
            </button>
          </h3>
          {reco.book.author ? (
            <p className="truncate text-xs text-on-media/75">{reco.book.author}</p>
          ) : null}
        </div>
      </div>
      <p className="line-clamp-2 px-1 text-sm leading-snug text-soft">{reco.reason}</p>
    </article>
  );
}

/** Contenu de la fiche : couverture, titre, et la raison personnelle mise en avant. */
function RecoDetail({ reco, onDismiss }: { reco: RecommendationView; onDismiss: () => void }) {
  const t = useTranslations("reading.recos");
  return (
    <div className="flex flex-col gap-6">
      <div className="relative isolate flex items-end gap-4 overflow-hidden rounded-3xl p-4 text-on-media">
        <AmbientCover src={reco.book.coverUrl} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-scrim/35" />
        <BookCover
          src={reco.book.coverUrl}
          title={reco.book.title}
          sizes="96px"
          className="w-20 shadow-2xl"
        />
        <div className="flex min-w-0 flex-col gap-1 pb-1">
          <p className="line-clamp-3 font-display text-xl leading-tight font-semibold tracking-tight">
            {reco.book.title}
          </p>
          {reco.book.author ? (
            <p className="truncate text-sm text-on-media/75">{reco.book.author}</p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-module-read uppercase">
          {t("why")}
        </p>
        <p className="font-display text-lg leading-relaxed text-fg">{reco.reason}</p>
      </div>
      <div className="flex items-center justify-between gap-4">
        <Link
          href={`/reading/${reco.book.id}`}
          className="inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-soft outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t("seeBook")}
          <ArrowRightIcon className="size-4" />
        </Link>
        {/* Écarter la reco : discret, pour ne pas concurrencer l'ajout. */}
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex items-center gap-1 rounded-full text-sm text-muted underline-offset-4 outline-none hover:text-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <CloseIcon aria-hidden className="size-3.5" />
          {t("dismiss")}
        </button>
      </div>
    </div>
  );
}
