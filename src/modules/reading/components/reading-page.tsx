import { getTranslations } from "next-intl/server";

import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SectionHeader } from "@/components/ui/section-header";
import { SnapCarousel } from "@/components/ui/snap-carousel";
import { BlobStat } from "@/components/ui/info-group";
import { FluidEntity } from "@/components/ui/fluid-entity";

import { getActiveRecommendations, getLibrary } from "../queries";
import { AddBook } from "./add-book";
import { CurrentBookHero } from "./current-book-hero";
import { Library } from "./library";
import { RecoSection } from "./reco-section";

/**
 * Page principale du module Lecture (/reading) :
 * en-tête + chiffres + recherche, livres en cours, recos, bibliothèque.
 */
export async function ReadingPage({ userId }: { userId: string }) {
  const [t, library, recos] = await Promise.all([
    getTranslations("reading"),
    getLibrary(userId),
    getActiveRecommendations(userId),
  ]);
  const reading = library.filter((entry) => entry.status === "READING");
  const read = library.filter((entry) => entry.status === "READ").length;
  const toRead = library.filter((entry) => entry.status === "TO_READ").length;

  return (
    <div className="flex flex-col gap-12">
      {/* Fond de la page : dégradé vert qui monte depuis le bas et se fond vers le haut. */}
      <PageBackdrop />

      <header className="flex flex-col gap-6">
        {/* Le nom du module est dans la barre du haut ; le titre reste pour les lecteurs d'écran. */}
        <h1 className="sr-only">{t("title")}</h1>
        <AddBook />
        <div role="group" aria-label={t("summary.label")} className="grid grid-cols-3">
          <BlobStat value={reading.length} label={t("summary.reading")} tone="entity" index={0} />
          <BlobStat
            value={read}
            label={t("summary.read", { count: read })}
            tone="strong"
            index={1}
          />
          <BlobStat value={toRead} label={t("summary.toRead")} tone="soft" index={2} />
        </div>
      </header>

      <section aria-labelledby="reading-current" className="flex flex-col gap-5">
        <SectionHeader
          id="reading-current"
          title={t("current")}
          action={
            reading.length > 1 ? (
              <span className="text-sm text-muted tabular-nums">{reading.length}</span>
            ) : undefined
          }
        />
        {reading.length === 0 ? (
          <div className="flex items-center gap-5 rounded-4xl border border-border bg-surface/70 p-6 inset-shadow-glass">
            <FluidEntity size="md" className="shrink-0" />
            <div className="flex flex-col gap-1">
              <p className="font-display text-lg font-semibold tracking-tight">
                {t("noCurrentTitle")}
              </p>
              <p className="text-sm text-soft">{t("noCurrentBody")}</p>
            </div>
          </div>
        ) : reading.length === 1 ? (
          <CurrentBookHero entry={reading[0]} />
        ) : (
          <SnapCarousel label={t("current")} itemClassName="w-[86%] max-w-md" dots>
            {reading.map((entry) => (
              <CurrentBookHero key={entry.userBookId} entry={entry} />
            ))}
          </SnapCarousel>
        )}
      </section>

      <RecoSection recos={recos} needsMore={recos.length < 3} />

      <Library entries={library.filter((entry) => entry.status !== "READING")} />
    </div>
  );
}
