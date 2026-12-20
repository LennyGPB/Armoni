import "server-only";

import { defaultTimeZone, isLocale, isTimeZone, type Locale } from "@/i18n/config";
import { prisma } from "@/lib/prisma";
import type { ToneKey } from "@/lib/profile/options";
import { defaultCurrency, readBudgetCurrency } from "@/modules/registry";

import { formatUserContext } from "./context-format";
import { knownModules } from "@/modules/keys";
import type { DumpUserContext } from "./dump/run";

/**
 * Contexte utilisateur injecté dans les prompts : portrait, aspirations, modules actifs et réglages,
 * ton, langue, fuseau.
 */
export type UserContext = DumpUserContext & {
  locale: Locale;
  timeZone: string;
  tone: ToneKey;
};

export async function getUserContext(
  userId: string,
  options: {
    timeZone?: string;
    /** false pour (re)générer le portrait : l'ancien ne doit pas servir de modèle. */
    withPortrait?: boolean;
  } = {},
): Promise<UserContext> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      locale: true,
      timeZone: true,
      profile: true,
      modules: { select: { key: true, enabled: true, settings: true } },
      habits: { where: { status: "ACTIVE" }, select: { id: true, name: true } },
    },
  });

  const locale: Locale = isLocale(user.locale) ? user.locale : "fr";
  const timeZone =
    options.timeZone ??
    (user.timeZone && isTimeZone(user.timeZone) ? user.timeZone : defaultTimeZone);
  const tone: ToneKey = user.profile?.tone ?? "BUDDY";
  const { profileText, enabledModules } = formatUserContext({
    aiSummary: options.withPortrait === false ? null : (user.profile?.aiSummary ?? null),
    identityTags: user.profile?.identityTags ?? [],
    identity: user.profile?.identity ?? null,
    aspirations: user.profile?.aspirations ?? [],
    interests: user.profile?.interests ?? [],
    rhythm: user.profile?.rhythm,
    tone,
    // Habitudes (module Routines) : la table `Habit` fait foi.
    modules: knownModules(user.modules).map((module) =>
      module.key === "ROUTINES"
        ? {
            ...module,
            settings: {
              ...(typeof module.settings === "object" && module.settings ? module.settings : {}),
              habits: user.habits,
            },
          }
        : module,
    ),
  });
  const budget = user.modules.find((module) => module.key === "BUDGET")?.settings;

  return {
    profileText,
    enabledModules,
    defaultCurrency: readBudgetCurrency(budget) ?? defaultCurrency(locale, timeZone),
    locale,
    timeZone,
    tone,
  };
}
