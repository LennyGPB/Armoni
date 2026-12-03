"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { BareInput } from "@/components/ui/bare-input";
import { BookResultsSkeleton } from "@/components/ui/book-results-skeleton";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { Book } from "@/modules/registry";
import { searchCatalog, type CatalogSuggestion } from "@/modules/reading/search-action";

type BooksInputProps = {
  /** Lu par les lecteurs d'écran (le titre visible est porté par la question). */
  label: string;
  placeholder?: string;
  value: readonly Book[];
  maxItems: number;
  onChange: (value: Book[]) => void;
};

type Suggestion = CatalogSuggestion;

/** Teintes de tranche pour un livre sans couverture (tokens de modules, stables par titre). */
const SPINES = [
  "bg-module-read/20 text-module-read",
  "bg-module-food/20 text-module-food",
  "bg-module-trip/20 text-module-trip",
  "bg-module-routine/20 text-module-routine",
  "bg-module-budget/20 text-module-budget",
] as const;
const spineFor = (title: string) =>
  SPINES[[...title].reduce((sum, char) => sum + char.charCodeAt(0), 0) % SPINES.length];

/**
 * Champ « page blanche » avec curseur et autocomplétion du catalogue (serveur : Google Books,
 * Open Library en secours ; couvertures) juste
 * en dessous, puis l'étagère : un emplacement en forme de couverture par livre attendu.
 * La recherche part du navigateur, après une courte pause de frappe.
 */
export function BooksInput({ label, placeholder, value, maxItems, onChange }: BooksInputProps) {
  const t = useTranslations("registryCommon");
  const uid = useId();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  // Recherche à laquelle correspondent les résultats affichés (différente → chargement).
  const [resultsFor, setResultsFor] = useState("");
  // Valeur à jour, pour compléter un livre quand la recherche de couverture répond.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchCatalog(q);
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setResultsFor(q);
        }
      } catch {
        // Hors ligne : on garde la saisie libre (et on arrête le chargement).
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setResultsFor(q);
        }
      }
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const full = value.length >= maxItems;

  function add(book: Book) {
    const title = book.title.trim().slice(0, 160);
    if (!title || full || value.some((b) => b.title === title)) return;
    onChange([...value, { ...book, title }]);
    setQuery("");
    setSuggestions([]);
  }

  /** Titre tapé à la main : on l'ajoute tout de suite, puis on complète couverture et auteur. */
  function addTyped(text: string) {
    const title = text.trim().slice(0, 160);
    if (!title) return;
    add({ title, author: null, cover: null });
    void searchCatalog(title)
      .then(([match]) => {
        if (!match) return;
        onChange(
          latest.current.map((b) =>
            b.title === title && b.cover === null
              ? { ...b, author: b.author ?? match.author, cover: match.cover }
              : b,
          ),
        );
      })
      .catch(() => {
        // Pas de couverture : la tranche colorée reste affichée.
      });
  }

  const trimmed = query.trim();
  const searching = trimmed.length >= 3 && resultsFor !== trimmed;
  const visibleSuggestions = trimmed.length >= 3 && !searching ? suggestions : [];
  const slots = Array.from({ length: maxItems }, (_, index) => value[index] ?? null);

  return (
    <div className="flex flex-col gap-6">
      {!full ? (
        <form
          className="relative"
          onSubmit={(event) => {
            event.preventDefault();
            addTyped(query);
          }}
        >
          <BareInput
            id={`${uid}-book`}
            label={label}
            value={query}
            autoComplete="off"
            enterKeyHint="done"
            placeholder={placeholder}
            onChange={(event) => setQuery(event.target.value)}
            className="pr-12"
          />
          {query.trim() ? (
            <button
              type="submit"
              aria-label={t("booksAdd")}
              className="absolute top-1/2 right-0 grid size-10 -translate-y-1/2 animate-pop place-items-center text-on-accent outline-none focus-visible:outline-2 focus-visible:outline-accent motion-reduce:animate-none"
            >
              <span
                aria-hidden
                className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button motion-reduce:animate-none"
              />
              <PlusIcon className="relative size-5" />
            </button>
          ) : null}
        </form>
      ) : null}

      {!full && searching ? <BookResultsSkeleton label={t("booksSearching")} /> : null}

      {!full && visibleSuggestions.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted">{t("booksSuggestions")}</p>
          <ul className="flex flex-col gap-1">
            {visibleSuggestions.map((suggestion) => (
              <li key={suggestion.key} className="animate-rise motion-reduce:animate-none">
                <button
                  type="button"
                  onClick={() =>
                    add({
                      title: suggestion.title,
                      author: suggestion.author,
                      cover: suggestion.cover,
                    })
                  }
                  className="flex w-full items-center gap-3 rounded-bubble-sm px-2 py-2 text-left outline-none hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="relative block h-14 w-10 shrink-0 overflow-hidden rounded-md border border-border bg-surface">
                    {suggestion.cover ? (
                      <Image
                        src={suggestion.cover}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium text-fg">{suggestion.title}</span>
                    {suggestion.author ? (
                      <span className="truncate text-sm text-muted">{suggestion.author}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Étagère : un emplacement par livre attendu. */}
      <ul className="grid grid-cols-3 gap-3">
        {slots.map((book, index) =>
          book ? (
            <li key={book.title} className="relative animate-pop motion-reduce:animate-none">
              <div
                className={cn(
                  "relative flex aspect-[2/3] items-end overflow-hidden rounded-bubble-sm border border-border p-2.5",
                  !book.cover && spineFor(book.title),
                )}
              >
                {book.cover ? (
                  <Image
                    src={book.cover}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 30vw, 160px"
                    className="object-cover"
                  />
                ) : (
                  <span className="line-clamp-4 font-display text-sm leading-tight font-semibold">
                    {book.title}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={t("booksRemove", { title: book.title })}
                onClick={() => onChange(value.filter((b) => b.title !== book.title))}
                className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full border border-border bg-bg text-soft transition-colors outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
              >
                <CloseIcon className="size-4" />
              </button>
            </li>
          ) : (
            <li
              key={`slot-${index}`}
              aria-hidden
              className="grid aspect-[2/3] place-items-center rounded-bubble-sm border border-dashed border-fg/15 text-fg/25"
            >
              <PlusIcon className="size-5" />
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
