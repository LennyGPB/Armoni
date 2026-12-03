import { getTranslations } from "next-intl/server";

import { ModuleCard } from "@/components/home/module-card";
import { getUserClock } from "@/lib/daily/clock";
import { MODULES } from "@/modules/registry";

import { daysUntil } from "../status";
import { getTrips, nextTrip } from "../service";

/** Carte d'accueil du Voyage : le prochain voyage, le compte à rebours, la préparation (jauge). */
export async function TravelHomeCard({
  userId,
  size = "md",
}: {
  userId: string;
  locale: "fr" | "en";
  size?: "md" | "lg";
}) {
  const [t, clock] = await Promise.all([getTranslations("travel"), getUserClock(userId)]);
  const trips = await getTrips(userId, clock.today);
  const trip = nextTrip(trips);
  const base = {
    tone: MODULES.TRAVEL.tone,
    icon: MODULES.TRAVEL.icon,
    label: t("card.label"),
    size,
  } as const;
  if (!trip)
    return (
      <ModuleCard
        {...base}
        href="/travel"
        title={t("card.none")}
        detail={t("card.noneDetail", { count: trips.filter((x) => x.phase === "IDEA").length })}
        muted
      />
    );
  return (
    <ModuleCard
      {...base}
      href={`/travel/${trip.id}`}
      title={trip.title}
      detail={
        trip.phase === "ONGOING"
          ? t("card.ongoing")
          : t("card.countdown", { count: daysUntil(trip.startDate ?? clock.today, clock.today) })
      }
      figure={`${Math.round(trip.preparation * 100)} %`}
      fill={Math.round(trip.preparation * 100)}
    />
  );
}
