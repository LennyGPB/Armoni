import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { SessionRunner } from "@/modules/sport/components/session-runner";
import { getSportOverview } from "@/modules/sport/service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sport.today");
  return { title: t("label") };
}

/** Vue séance du jour (plein écran). */
export default async function SessionPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, overview] = await Promise.all([
    getTranslations("sport.session"),
    getUserClock(userId).then(getSportOverview),
  ]);
  if (!overview.today)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <FluidEntity size="lg" listening />
        <p className="font-display text-xl font-semibold">{t("noSession")}</p>
        <Link href="/sport" className="text-accent hover:underline">
          {t("back")}
        </Link>
      </div>
    );
  return <SessionRunner session={overview.today} />;
}
