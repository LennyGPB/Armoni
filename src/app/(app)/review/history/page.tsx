import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";

import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { listReviews } from "@/lib/review/service";
import { cn } from "@/lib/utils";
import { BackBlob } from "@/modules/budget/components/back-link";

/** Les revues passées : faites, passées, ou pas faites. */
export default async function ReviewHistoryPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, format, reviews] = await Promise.all([
    getTranslations("review"),
    getFormatter(),
    listReviews(userId),
  ]);

  return (
    <div className="flex flex-col">
      <PageBackdrop />
      <header className="mb-8 flex items-center gap-3">
        <BackBlob href="/review" label={t("back")} />
        <h1 className="font-display text-xl font-semibold tracking-tight">{t("history.title")}</h1>
      </header>
      {reviews.length === 0 ? (
        <p className="text-sm text-muted">{t("history.empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map((review) => (
            <li key={review.weekStart}>
              <Link
                href={`/review/${review.weekStart}`}
                className="flex flex-col gap-2 rounded-4xl bg-surface/70 p-5 inset-shadow-glass transition-colors outline-none hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">
                    {t("history.week", {
                      date: format.dateTime(new Date(`${review.weekStart}T12:00:00Z`), {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      }),
                    })}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium",
                      review.status === "DONE" ? "bg-accent/15 text-accent" : "bg-fg/6 text-muted",
                    )}
                  >
                    {t(`history.status.${review.status}`)}
                  </span>
                </div>
                {review.summary ? (
                  <p className="line-clamp-2 text-sm text-soft">{review.summary}</p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
