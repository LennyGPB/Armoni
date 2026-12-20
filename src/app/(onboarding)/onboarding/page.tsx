import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { OnboardingFlow, type OnboardingInitial } from "@/components/onboarding/onboarding-flow";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IDENTITIES, isKnownOption, readRhythm } from "@/lib/profile/options";
import { buildSteps, isOnboardingStep } from "@/lib/profile/steps";
import { knownModules } from "@/modules/keys";
import { MODULE_KEYS, readRoutinesSettings, type ModuleAnswers } from "@/modules/registry";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("onboarding.welcome");
  return { title: t("title") };
}

export default async function OnboardingPage() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      onboardedAt: true,
      profile: true,
      modules: { select: { key: true, enabled: true, settings: true } },
    },
  });
  // Session en retard sur la base (onboarding fini ailleurs) : on rafraîchit le jeton
  // avant d'aller à l'accueil, sinon le proxy nous renverrait ici en boucle.
  if (user?.onboardedAt) redirect("/api/session/refresh");

  const profile = user?.profile;
  const enabled = MODULE_KEYS.filter((key) =>
    user?.modules.some((module) => module.key === key && module.enabled),
  );
  const moduleAnswers: OnboardingInitial["moduleAnswers"] = {};
  for (const row of knownModules(user?.modules ?? [])) {
    if (typeof row.settings === "object" && row.settings && !Array.isArray(row.settings)) {
      moduleAnswers[row.key] = row.settings as ModuleAnswers;
    }
  }
  const routines = user?.modules.find((module) => module.key === "ROUTINES");

  // Reprise : l'étape enregistrée, si elle existe encore dans le parcours.
  const saved = profile?.onboardingStep;
  const steps = buildSteps(enabled);
  let step = isOnboardingStep(saved) && steps.includes(saved) ? saved : "welcome";
  if (step === "reveal" && !profile?.aiSummary) step = "generate";

  const initial: OnboardingInitial = {
    step,
    identity: {
      identityTags: (profile?.identityTags ?? []).filter((tag) => isKnownOption(IDENTITIES, tag)),
      identity: profile?.identity ?? null,
    },
    aspirations: profile?.aspirations ?? [],
    interests: profile?.interests ?? [],
    rhythm: readRhythm(profile?.rhythm),
    tone: profile?.tone ?? "BUDDY",
    modules: enabled,
    moduleAnswers,
    generated: profile?.aiSummary
      ? {
          aiSummary: profile.aiSummary,
          startTitle: profile.startTitle ?? "",
          suggestedHabits: readRoutinesSettings(routines?.settings).suggestedHabits,
        }
      : null,
  };

  return <OnboardingFlow initial={initial} />;
}
