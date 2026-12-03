"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { StarIcon } from "@/components/ui/icons";
import { MediaPill } from "@/components/ui/media-pill";
import { SectionHeader } from "@/components/ui/section-header";
import { cn } from "@/lib/utils";

import type { LibraryEntry } from "../queries";
import { BookCover } from "./book-cover";

const TABS = ["TO_READ", "READ", "ABANDONED"] as const;
type Tab = (typeof TABS)[number];

/** Cascade d'apparition des couvertures (au-delà, elles arrivent avec la dernière). */
const RISE_DELAYS = [
  "",
  "[animation-delay:40ms]",
  "[animation-delay:80ms]",
  "[animation-delay:120ms]",
  "[animation-delay:160ms]",
  "[animation-delay:200ms]",
  "[animation-delay:240ms]",
  "[animation-delay:280ms]",
];

/** Bibliothèque : puces À lire / Lus / Abandonnés, puis grille de couvertures. */
export function Library({ entries }: { entries: LibraryEntry[] }) {
  const t = useTranslations("reading.library");
  const [tab, setTab] = useState<Tab>("TO_READ");
  const list = entries.filter((entry) => entry.status === tab);

  return (
    <section aria-labelledby="reading-library" className="flex flex-col gap-5">
      <SectionHeader
        id="reading-library"
        title={t("title")}
        action={
          <span className="text-sm text-muted tabular-nums">
            {t("total", { count: entries.length })}
          </span>
        }
      />

      <ChipGroup
        legend={t("tabsLegend")}
        hideLegend
        compact
        options={TABS.map((key) => ({
          value: key,
          label: t("tabLabel", {
            label: t(`tabs.${key}`),
            count: entries.filter((entry) => entry.status === key).length,
          }),
        }))}
        value={[tab]}
        onChange={(next) => {
          const picked = TABS.find((key) => key === next[0]);
          if (picked) setTab(picked);
        }}
      />

      {list.length === 0 ? (
        <div className="flex items-center gap-4 rounded-4xl border border-border bg-surface/70 p-5 inset-shadow-glass">
          <FluidEntity size="sm" className="shrink-0" />
          <p className="text-soft">{t(`empty.${tab}`)}</p>
        </div>
      ) : (
        // Nouvelle grille à chaque onglet : la cascade d'apparition se rejoue.
        <ul key={tab} className="grid grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-4">
          {list.map((entry, index) => (
            <li
              key={entry.userBookId}
              className={cn(
                "animate-rise [animation-fill-mode:backwards] motion-reduce:animate-none",
                RISE_DELAYS[Math.min(index, RISE_DELAYS.length - 1)],
              )}
            >
              <Link
                href={`/reading/${entry.id}`}
                className="group flex flex-col gap-2.5 rounded-xl outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                <div className="relative">
                  <BookCover
                    src={entry.coverUrl}
                    title={entry.title}
                    sizes="(max-width: 640px) 30vw, 170px"
                    className="shadow-md transition-[translate,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-xl motion-reduce:transition-none"
                  />
                  {entry.rating ? (
                    <MediaPill className="absolute bottom-2 left-2 h-6 gap-1 bg-scrim/45 px-2 tabular-nums">
                      <StarIcon className="size-3 fill-current" />
                      {entry.rating}
                    </MediaPill>
                  ) : null}
                </div>
                <span className="flex flex-col gap-0.5">
                  <span className="line-clamp-2 text-sm leading-tight font-semibold">
                    {entry.title}
                  </span>
                  {entry.author ? (
                    <span className="truncate text-xs text-muted">{entry.author}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
