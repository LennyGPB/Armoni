import type { useTranslations } from "next-intl";

import type { TitleTier } from "@/lib/progress/level";
import type { QuestMetric } from "@/lib/progress/quests";

type Translate = ReturnType<typeof useTranslations<"progress">>;

const NO_SPEND = ["food", "leisure", "shopping"] as const;
const isNoSpendCategory = (value: string | null): value is (typeof NO_SPEND)[number] =>
  value !== null && (NO_SPEND as readonly string[]).includes(value);

/** Objectif lisible d'une quête (« 3 séances de sport », « Zéro resto ni café ce week-end »). */
export function questGoal(
  t: Translate,
  quest: { metric: QuestMetric; target: number; category: string | null },
): string {
  if (quest.metric === "NO_SPEND_WEEKEND" && isNoSpendCategory(quest.category))
    return t(`quests.noSpend.${quest.category}`);
  return t(`quests.metric.${quest.metric}`, { target: quest.target });
}

/** Titre de la quête (écrit par l'IA), ou titre par défaut traduit. */
export function questTitle(t: Translate, quest: { metric: QuestMetric; title: string }): string {
  return quest.title || t(`quests.defaultTitle.${quest.metric}`);
}

/** Titre d'un niveau : celui écrit pour l'utilisateur, sinon le titre par défaut du palier. */
export function levelTitle(t: Translate, title: string | null, tier: TitleTier): string {
  return title ?? t(`titles.fallback.${tier}`);
}
