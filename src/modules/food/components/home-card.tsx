import { getTranslations } from "next-intl/server";

import { ModuleCard } from "@/components/home/module-card";
import { getUserClock } from "@/lib/daily/clock";
import { MODULES } from "@/modules/registry";

import { getFoodOverview } from "../service";

/** Carte d'accueil de l'Alimentation : le repas de ce soir, les articles restants sur la liste. */
export async function FoodHomeCard({
  userId,
  size = "md",
}: {
  userId: string;
  locale: "fr" | "en";
  size?: "md" | "lg";
}) {
  const [t, clock] = await Promise.all([getTranslations("food"), getUserClock(userId)]);
  const overview = await getFoodOverview(clock);
  return (
    <ModuleCard
      href={MODULES.FOOD.routes?.main ?? "/food"}
      tone={MODULES.FOOD.tone}
      icon={MODULES.FOOD.icon}
      label={t("card.label")}
      size={size}
      title={
        overview.tonight
          ? overview.tonight.recipe.title
          : overview.plan
            ? t("card.nothing")
            : t("card.noPlan")
      }
      detail={overview.toBuy > 0 ? t("card.toBuy", { count: overview.toBuy }) : undefined}
      figure={
        overview.tonight ? t("card.minutes", { count: overview.tonight.recipe.minutes }) : undefined
      }
      muted={!overview.plan}
    />
  );
}
