import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { ArrowLeftIcon, StarIcon } from "@/components/ui/icons";
import { InfoGroup, InfoRow, StatTile } from "@/components/ui/info-group";
import { SectionHeader } from "@/components/ui/section-header";

import { cleanDescription } from "../catalog/clean";
import { getBookDetail } from "../queries";
import { AddToLibraryBar, ProgressPanel, RatingPanel, StatusMenu } from "./book-controls";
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
        </div>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <StatTile value={book.pageCount ?? "—"} label={t("detail.statPages")} />
        <StatTile value={book.publishedYear ?? "—"} label={t("detail.statYear")} />
        <StatTile
          value={userBook?.rating ? `${userBook.rating}/5` : "—"}
          label={t("detail.rating")}
        />
      </div>

      {userBook ? (
        <>
          <ProgressPanel
            bookId={book.id}
            title={book.title}
            pageCount={book.pageCount}
            progress={detail.progress}
            progressPages={userBook.progressPages}
            eveningsLeft={detail.eveningsLeft}
            coverColor={detail.coverColor}
          />
          <RatingPanel bookId={book.id} rating={userBook.rating} />
        </>
      ) : null}

      {description ? (
        <section aria-labelledby="book-about" className="flex flex-col gap-3">
          <SectionHeader id="book-about" title={t("detail.about")} />
          <ExpandableText text={description} />
        </section>
      ) : null}

      <BookNotes bookId={book.id} notes={detail.notes} />

      <section aria-labelledby="book-sessions" className="flex flex-col gap-4">
        <SectionHeader
          id="book-sessions"
          title={t("detail.sessions")}
          action={
            detail.sessions.length > 0 ? (
              <span className="text-sm text-muted tabular-nums">{detail.sessions.length}</span>
            ) : undefined
          }
        />
        {detail.sessions.length === 0 ? (
          <p className="text-sm text-muted">{t("detail.noSessions")}</p>
        ) : (
          <InfoGroup>
            {detail.sessions.map((session) => (
              <InfoRow
                key={session.id}
                label={
                  <span className="first-letter:uppercase">
                    {format.dateTime(session.date, "long")}
                  </span>
                }
              >
                <span className="rounded-full bg-module-read/12 px-3 py-1 text-sm font-medium text-module-read tabular-nums">
                  {session.pages
                    ? t("detail.sessionPages", { count: session.pages })
                    : t("detail.sessionNoPages")}
                </span>
              </InfoRow>
            ))}
          </InfoGroup>
        )}
      </section>

      {userBook ? null : <AddToLibraryBar title={book.title} author={book.authors[0] ?? null} />}
    </div>
  );
}
