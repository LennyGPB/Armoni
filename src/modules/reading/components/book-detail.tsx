import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { ArrowLeftIcon, BookIcon, HistoryIcon, StarIcon } from "@/components/ui/icons";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";

import { cleanDescription } from "../catalog/clean";
import { getBookDetail } from "../queries";
import { AddToLibraryBar, ProgressPanel, RatingStars, StatusMenu } from "./book-controls";
import { AmbientCover, BookCover } from "./book-cover";
import { BookNotes } from "./book-notes";
import { ExpandableText } from "./expandable-text";

/** Fiche d'un livre (/reading/[bookId]). */
export async function BookDetail({ userId, bookId }: { userId: string; bookId: string }) {
  const [t, format, detail] = await Promise.all([
    getTranslations("reading"),
    getFormatter(),
    getBookDetail(userId, bookId),
  ]);
  if (!detail) notFound();
  const { book, userBook } = detail;
  // Nettoyé aussi à l'affichage : les fiches enregistrées avant le nettoyage à l'import.
  const description = cleanDescription(book.description);
  // Année et nombre de pages : une seule ligne discrète sous l'auteur.
  const meta = [
    book.publishedYear ? String(book.publishedYear) : null,
    book.pageCount ? t("detail.pages", { count: book.pageCount }) : null,
  ].filter((part): part is string => part !== null);

  return (
    <div className="relative isolate flex flex-col gap-8">
      {/* Ambiance : la couverture floutée derrière le haut de la fiche, fondue dans le fond. */}
      <div aria-hidden className="absolute -inset-x-5 -top-8 -z-10 h-[38rem] md:-inset-x-8">
        <AmbientCover src={book.coverUrl} className="opacity-70" />
        <div className="absolute inset-0 bg-linear-to-b from-bg/20 via-bg/50 via-60% to-bg" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <Link
          href="/reading"
          aria-label={t("detail.back")}
          className="group relative grid size-11 place-items-center rounded-full text-on-accent transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none"
        >
          {/* Même goutte d'accent que le « + » de la recherche. */}
          <span
            aria-hidden
            className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button transition-transform duration-300 group-hover:scale-110 motion-reduce:animate-none motion-reduce:transition-none"
          />
          <ArrowLeftIcon className="relative size-5 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none" />
        </Link>
        {userBook ? <StatusMenu bookId={book.id} status={userBook.status} /> : null}
      </div>

      <header className="flex items-end gap-5">
        <BookCover
          src={book.coverUrl}
          title={book.title}
          sizes="140px"
          priority
          className="w-32 shadow-2xl"
        />
        <div className="flex min-w-0 flex-col gap-2 pb-1">
          {detail.community ? (
            <p className="inline-flex items-center gap-1.5 self-start rounded-full border border-fg/12 bg-linear-to-br from-fg/12 via-fg/5 to-fg/2 px-3 py-1 text-sm inset-shadow-glass backdrop-blur-xl">
              <StarIcon aria-hidden className="size-4 fill-module-read text-module-read" />
              <span className="font-display font-semibold tabular-nums">
                {format.number(detail.community.average, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </span>
              <span className="text-muted">
                {t("detail.communityCount", { count: detail.community.count })}
              </span>
            </p>
          ) : null}
          <h1 className="font-display text-[2rem] leading-[1.05] font-semibold tracking-tight text-balance">
            {book.title}
          </h1>
          {book.authors.length > 0 ? <p className="text-soft">{book.authors.join(", ")}</p> : null}
          {meta.length > 0 ? (
            <p className="text-sm text-muted tabular-nums">{meta.join(" · ")}</p>
          ) : null}
          {userBook ? <RatingStars bookId={book.id} rating={userBook.rating} /> : null}
        </div>
      </header>

      {/* Les blocs de la fiche, reliés comme sur l'accueil. */}
      <div className="flex flex-col">
        <LinkedBlocks>
          {userBook ? (
            <ProgressPanel
              bookId={book.id}
              title={book.title}
              pageCount={book.pageCount}
              progress={detail.progress}
              progressPages={userBook.progressPages}
              eveningsLeft={detail.eveningsLeft}
              coverColor={detail.coverColor}
            />
          ) : null}

          {description ? (
            <ToneBlock
              tone="read"
              icon={BookIcon}
              title={t("detail.about")}
              titleId="book-about"
              className="pb-5"
            >
              <div className="pt-3">
                <ExpandableText text={description} />
              </div>
            </ToneBlock>
          ) : null}

          <BookNotes bookId={book.id} notes={detail.notes} />

          {/* Les sessions, seulement s'il y en a : date, pages lues. */}
          {detail.sessions.length > 0 ? (
            <ToneBlock
              tone="read"
              icon={HistoryIcon}
              title={t("detail.sessions")}
              titleId="book-sessions"
              aside={
                <span className="text-sm text-muted tabular-nums">{detail.sessions.length}</span>
              }
            >
              <ul className="flex flex-col divide-y divide-fg/8 pt-1">
                {detail.sessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <span className="first-letter:uppercase">
                      {format.dateTime(session.date, "long")}
                    </span>
                    <span className="text-muted tabular-nums">
                      {session.pages
                        ? t("detail.sessionPages", { count: session.pages })
                        : t("detail.sessionNoPages")}
                    </span>
                  </li>
                ))}
              </ul>
            </ToneBlock>
          ) : null}
        </LinkedBlocks>
      </div>

      {userBook ? null : <AddToLibraryBar title={book.title} author={book.authors[0] ?? null} />}
    </div>
  );
}
