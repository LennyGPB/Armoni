import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";

import { ReviewRecap } from "@/components/review/review-flow";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { isLocalDay } from "@/lib/daily/day";
import { getReview } from "@/lib/review/service";
import { BackBlob } from "@/modules/budget/components/back-link";

/** Une revue passée, telle qu'elle a été faite (ou passée). */
export default async function PastReviewPage({ params }: PageProps<"/review/[week]">) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { week } = await params;
  if (!isLocalDay(week)) notFound();

  const [t, format, review] = await Promise.all([
    getTranslations("review"),
    getFormatter(),
    getReview(userId, week),
  ]);
  if (!review) notFound();

  return (
    <div className="flex flex-col">
      <PageBackdrop />
      <header className="mb-8 flex items-center gap-3">
        <BackBlob href="/review/history" label={t("back")} />
        <div className="flex min-w-0 flex-col">
          <h1 className="truncate font-display text-xl font-semibold tracking-tight">
            {t("history.week", {
              date: format.dateTime(new Date(`${week}T12:00:00Z`), {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              }),
            })}
          </h1>
          <span className="text-xs text-muted">{t(`history.status.${review.status}`)}</span>
        </div>
      </header>
      <ReviewRecap facts={review.facts} summary={review.summary} choices={review.choices} />
    </div>
  );
}
