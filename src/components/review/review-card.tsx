import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { pendingReviewWeek } from "@/lib/review/service";

import { SkipReviewButton } from "./skip-review-button";

/** Accueil : « Ta revue de la semaine est prête » (dimanche soir → lundi soir, tant qu'elle n'est pas faite). */
export async function ReviewCard({ userId }: { userId: string }) {
  const week = await pendingReviewWeek(userId);
  if (!week) return null;
  const t = await getTranslations("review.card");
  return (
    <section
      aria-labelledby="review-card"
      className="relative flex animate-rise flex-col gap-4 overflow-hidden rounded-4xl border border-accent/25 bg-accent/10 p-6 inset-shadow-glass motion-reduce:animate-none"
    >
      {/* Une goutte qui ondule dans le coin : la semaine se pose. */}
      <span
        aria-hidden
        className="absolute -top-8 -right-8 size-28 animate-blob rounded-blob bg-accent/15 motion-reduce:animate-none"
      />
      <div className="relative flex flex-col gap-1.5">
        <h2 id="review-card" className="font-display text-lg font-semibold tracking-tight">
          {t("title")}
        </h2>
        <p className="text-sm text-soft">{t("body")}</p>
      </div>
      <div className="relative flex flex-wrap items-center gap-2">
        <Link href="/review" className={buttonVariants({ size: "sm" })}>
          {t("open")}
          <ArrowRightIcon className="transition-transform group-hover/button:translate-x-0.5" />
        </Link>
        <SkipReviewButton week={week} label={t("skip")} />
      </div>
    </section>
  );
}
