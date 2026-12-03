import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ArrowLeftIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { HistoryList } from "@/modules/sport/components/history-list";
import { getSportOverview } from "@/modules/sport/service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sport.history");
  return { title: t("title") };
}

export default async function HistoryPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, overview] = await Promise.all([
    getTranslations("sport.history"),
    getUserClock(userId).then(getSportOverview),
  ]);
  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <Link
          href="/sport"
          aria-label={t("back")}
          className="group relative grid size-11 shrink-0 place-items-center rounded-full text-on-accent transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none"
        >
          <span
            aria-hidden
            className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button transition-transform duration-300 group-hover:scale-110 motion-reduce:animate-none motion-reduce:transition-none"
          />
          <ArrowLeftIcon className="relative size-5" />
        </Link>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t("title")}</h1>
      </div>
      <HistoryList entries={overview.history} />
    </div>
  );
}
