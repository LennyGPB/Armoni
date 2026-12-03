import { getTranslations } from "next-intl/server";

import { ModuleCard } from "@/components/home/module-card";
import { MODULES } from "@/modules/registry";

import { getHomeCardData } from "../queries";

/** Carte d'accueil de la Lecture : le livre en cours (progression liquide), sinon la meilleure reco. */
export async function ReadingHomeCard({
  userId,
  size = "md",
}: {
  userId: string;
  locale: "fr" | "en";
  size?: "md" | "lg";
}) {
  const [t, data] = await Promise.all([getTranslations("reading"), getHomeCardData(userId)]);
  const base = {
    href: MODULES.READING.routes?.main ?? "/reading",
    tone: MODULES.READING.tone,
    icon: MODULES.READING.icon,
    label: t("card.label"),
    size,
  } as const;

  if (data.current) {
    return (
      <ModuleCard
        {...base}
        title={data.current.title}
        detail={
          data.current.eveningsLeft !== null
            ? t("eveningsLeft", { count: data.current.eveningsLeft })
            : (data.current.author ?? undefined)
        }
        figure={t("progress", { percent: data.current.progress })}
        fill={data.current.progress}
      />
    );
  }
  if (data.nextReco) {
    return (
      <ModuleCard
        {...base}
        title={data.nextReco.book.title}
        detail={[t("card.recoFor"), data.nextReco.book.author].filter(Boolean).join(" · ")}
      />
    );
  }
  return <ModuleCard {...base} title={t("card.emptyTitle")} detail={t("card.emptyDetail")} muted />;
}
