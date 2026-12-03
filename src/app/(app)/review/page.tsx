import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ReviewFlow } from "@/components/review/review-flow";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { HistoryIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { shiftDay } from "@/lib/daily/day";
import { availableWeek, ensureReview } from "@/lib/review/service";
import { BackBlob } from "@/modules/budget/components/back-link";

/** La revue de la semaine (dimanche soir → lundi soir). */
export default async function ReviewPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const t = await getTranslations("review");

  return (
    <div className="flex flex-col">
      <PageBackdrop />
      <header className="mb-6 flex items-center gap-3">
        <BackBlob href="/" label={t("back")} />
        <h1 className="flex-1 truncate font-display text-xl font-semibold tracking-tight">
          {t("title")}
        </h1>
        <Link href="/review/history" className={SECTION_ACTION}>
          <HistoryIcon />
          {t("historyLink")}
        </Link>
      </header>
      <Suspense fallback={<ReviewLoading />}>
        <ReviewContent userId={userId} />
      </Suspense>
    </div>
  );
}

async function ReviewContent({ userId }: { userId: string }) {
  const [t, format, clock] = await Promise.all([
    getTranslations("review"),
    getFormatter(),
    getUserClock(userId),
  ]);
  const week = availableWeek(clock);
  if (!week)
    return (
      <div className="flex flex-col items-center gap-4 rounded-4xl bg-surface/70 p-8 text-center inset-shadow-glass">
        <FluidEntity size="md" className="size-16" />
        <p className="text-sm text-soft">{t("notAvailable")}</p>
      </div>
    );

  const review = await ensureReview(userId);
  if (!review) redirect("/review/history");
  if (review.status !== "PENDING") redirect(`/review/${review.weekStart}`);

  const range = (day: string) =>
    format.dateTime(new Date(`${day}T12:00:00Z`), {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
  return (
    <div className="flex flex-col gap-6">
      <p className="-mt-3 text-sm text-muted">
        {t("weekRange", {
          from: range(review.weekStart),
          to: range(shiftDay(review.weekStart, 6)),
        })}
      </p>
      <ReviewFlow
        weekStart={review.weekStart}
        today={clock.today}
        facts={review.facts}
        summary={review.summary}
        proposals={review.proposals}
        options={review.options}
      />
    </div>
  );
}

async function ReviewLoading() {
  const t = await getTranslations("review");
  return (
    <div
      role="status"
      aria-label={t("title")}
      className="flex flex-col items-center gap-5 rounded-4xl bg-surface/70 p-10 inset-shadow-glass"
    >
      <FluidEntity size="lg" lively listening className="size-24" />
      <div className="flex w-full flex-col gap-3">
        {["w-full", "w-11/12", "w-3/5"].map((width) => (
          <span key={width} className={`h-3 ${width} animate-pulse rounded-full bg-fg/8`} />
        ))}
      </div>
    </div>
  );
}
