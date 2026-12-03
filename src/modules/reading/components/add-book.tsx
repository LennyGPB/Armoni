"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState, useTransition } from "react";

import { BareInput } from "@/components/ui/bare-input";
import { BlobPlus } from "@/components/ui/blob-plus";
import { BookResultsSkeleton } from "@/components/ui/book-results-skeleton";
import { ChipGroup } from "@/components/ui/chip-group";
import { CheckIcon, SearchIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { addBook } from "../actions";
import { searchCatalog, type CatalogSuggestion } from "../search-action";
import type { ReadingStatusKey } from "../types";
import { BookCover } from "./book-cover";

const TARGETS = ["TO_READ", "READING", "READ"] as const satisfies readonly ReadingStatusKey[];
type Target = (typeof TARGETS)[number];

/** Barre de recherche en haut de la page : ouvre une fiche pour trouver et ajouter un livre. */
export function AddBook() {
  const t = useTranslations("reading.add");
  const tStatus = useTranslations("reading.statuses");
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<Target>("TO_READ");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<CatalogSuggestion[]>([]);
  // Recherche à laquelle correspondent les résultats affichés (différente → chargement).
  const [resultsFor, setResultsFor] = useState("");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [, startAdding] = useTransition();

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const results = await searchCatalog(q).catch(() => []);
      if (cancelled) return;
      setSuggestions(results);
      setResultsFor(q);
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function close() {
    setOpen(false);
    setQuery("");
    setSuggestions([]);
    setAdded(new Set());
  }

  function add(suggestion: CatalogSuggestion) {
    setPendingKey(suggestion.key);
    startAdding(async () => {
      const result = await addBook({
        title: suggestion.title,
        author: suggestion.author,
        status: target,
      });
      setPendingKey(null);
      if (result.ok) {
        setAdded((current) => new Set(current).add(suggestion.key));
        router.refresh();
      }
    });
  }

  const trimmed = query.trim();
  const searching = trimmed.length >= 3 && resultsFor !== trimmed;
  const visible = trimmed.length >= 3 && !searching ? suggestions : [];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group flex h-16 w-full items-center gap-3 rounded-full border border-border bg-surface/70 pr-2 pl-2.5 text-left inset-shadow-glass backdrop-blur-md",
          "transition-[border-color,scale] duration-200 hover:border-accent/40 active:scale-[0.99]",
          "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          "motion-reduce:transition-none",
        )}
      >
        {/* Loupe dans un blob vivant. */}
        <span className="relative grid size-11 shrink-0 place-items-center text-accent">
          <span
            aria-hidden
            className="absolute inset-0 animate-blob rounded-blob bg-accent/15 transition-transform duration-300 group-hover:scale-110 motion-reduce:animate-none motion-reduce:transition-none"
          />
          <SearchIcon className="relative size-5" />
        </span>
        <span className="flex-1 truncate text-muted transition-colors group-hover:text-soft motion-reduce:transition-none">
          {t("trigger")}
        </span>
        <BlobPlus className="group-hover:rotate-90" />
      </button>

      <Sheet open={open} onClose={close} title={t("title")} tall>
        <div className="flex flex-col gap-6">
          <ChipGroup
            legend={t("target")}
            compact
            options={TARGETS.map((value) => ({ value, label: tStatus(value) }))}
            value={[target]}
            onChange={(next) => {
              const picked = TARGETS.find((value) => value === next[0]);
              if (picked) setTarget(picked);
            }}
          />
          <BareInput
            id={`${uid}-search`}
            label={t("searchLabel")}
            placeholder={t("placeholder")}
            value={query}
            autoComplete="off"
            autoFocus
            onChange={(event) => setQuery(event.target.value)}
          />
          {searching ? <BookResultsSkeleton label={t("searching")} /> : null}
          {visible.length > 0 ? (
            <ul aria-label={t("results")} className="-mx-2 flex flex-col">
              {visible.map((suggestion) => {
                const done = added.has(suggestion.key);
                return (
                  <li key={suggestion.key} className="animate-rise motion-reduce:animate-none">
                    <button
                      type="button"
                      disabled={done || pendingKey !== null}
                      aria-label={
                        done
                          ? t("added", { title: suggestion.title })
                          : t("addTitle", { title: suggestion.title })
                      }
                      onClick={() => add(suggestion)}
                      className="group flex w-full items-center gap-4 rounded-2xl p-2 text-left transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-default motion-reduce:transition-none"
                    >
                      <BookCover
                        src={suggestion.cover}
                        title={suggestion.title}
                        sizes="48px"
                        className="w-12"
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="line-clamp-2 font-display leading-tight font-semibold">
                          {suggestion.title}
                        </span>
                        {suggestion.author ? (
                          <span className="truncate text-sm text-muted">{suggestion.author}</span>
                        ) : null}
                      </span>
                      {done ? (
                        // Ajouté : même goutte d'accent, la coche remplace le « + ».
                        <span
                          aria-hidden
                          className="relative grid size-10 shrink-0 place-items-center text-on-accent"
                        >
                          <span className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button motion-reduce:animate-none" />
                          <CheckIcon className="relative size-4 animate-pop motion-reduce:animate-none" />
                        </span>
                      ) : (
                        <BlobPlus
                          className={cn(
                            "size-10 group-hover:rotate-90",
                            pendingKey === suggestion.key &&
                              "animate-pulse motion-reduce:animate-none",
                          )}
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </Sheet>
    </>
  );
}
