import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ArrowRightIcon } from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { MEDIA_GLASS, MediaPill } from "@/components/ui/media-pill";
import { cn } from "@/lib/utils";

import type { LibraryEntry } from "../queries";
import { AmbientCover, BookCover } from "./book-cover";

/**
 * Livre en cours, en grande carte : la couverture floutée en fond, la couverture nette devant,
 * le titre, puis un panneau de verre avec le tube liquide et les soirs restants.
 */
export async function CurrentBookHero({ entry }: { entry: LibraryEntry }) {
  const t = await getTranslations("reading");
  return (
    <Link
      href={`/reading/${entry.id}`}
      className={cn(
        "group relative isolate flex min-h-[24rem] flex-col overflow-hidden rounded-4xl p-5 text-on-media",
        "transition-[scale] duration-200 active:scale-[0.99]",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "motion-reduce:transition-none",
      )}
    >
      <AmbientCover src={entry.coverUrl} />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-b from-scrim/15 via-scrim/30 to-scrim/80"
      />

      <div className="flex items-center justify-between gap-3">
        <MediaPill>
          <span className="size-1.5 animate-pulse rounded-full bg-on-media motion-reduce:animate-none" />
          {t("statuses.READING")}
        </MediaPill>
        <span
          aria-hidden
          className={cn(
            "grid size-10 place-items-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none",
            MEDIA_GLASS,
          )}
        >
          <ArrowRightIcon className="size-4" />
        </span>
      </div>

      <div className="mt-auto flex items-end gap-5 pt-6">
        <BookCover
          src={entry.coverUrl}
          title={entry.title}
          sizes="120px"
          priority
          className="w-28 -rotate-3 shadow-2xl transition-transform duration-300 group-hover:rotate-0 motion-reduce:transition-none"
        />
        <div className="flex min-w-0 flex-col gap-1 pb-1">
          <p className="line-clamp-3 font-display text-2xl leading-tight font-semibold tracking-tight">
            {entry.title}
          </p>
          {entry.author ? (
            <p className="truncate text-sm text-on-media/75">{entry.author}</p>
          ) : null}
        </div>
      </div>

      <div className={cn("mt-5 flex flex-col gap-3 rounded-3xl p-4", MEDIA_GLASS)}>
        <LiquidTube
          percent={entry.progress}
          tone="read"
          color={entry.coverColor}
          label={t("progressLabel", { title: entry.title })}
          valueText={t("progress", { percent: entry.progress })}
        />
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-display text-xl font-semibold tabular-nums">
            {t("progress", { percent: entry.progress })}
          </span>
          <span className="text-sm text-on-media/80">
            {entry.eveningsLeft !== null
              ? t("eveningsLeft", { count: entry.eveningsLeft })
              : entry.progressPages !== null && entry.pageCount
                ? t("pageOf", { page: entry.progressPages, total: entry.pageCount })
                : null}
          </span>
        </div>
      </div>
    </Link>
  );
}
