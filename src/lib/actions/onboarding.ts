"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";

import { defaultTimeZone, isTimeZone } from "@/i18n/config";

import { generateProfile } from "@/lib/ai/profile/generate";
import { classifyAiError, type AiErrorCode } from "@/lib/ai/errors";
import { auth, unstable_update } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  enabledModules,
  isProfileSection,
  keepSuggestedHabits,
  saveEnabledModules,
  saveModuleAnswers,
  saveOnboardingStep,
  saveProfileSection,
} from "@/lib/profile/service";
import { defaultDailyTimes } from "@/lib/daily/day";
import { readRhythm } from "@/lib/profile/options";
import { isOnboardingStep, moduleOfStep } from "@/lib/profile/steps";
import { MODULE_SERVER } from "@/modules/registry.server";
import type { ModuleContext, OnboardingHighlight } from "@/modules/types";

/**
 * Onboarding : chaque écran est enregistré dès qu'on continue, avec l'étape suivante.
 * Si l'utilisateur quitte, il reprend exactement là où il en était.
 */

export type StepResult = { ok: true } | { ok: false; error: "unauthorized" | "invalid" };

async function userId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Enregistre un écran (section du profil, modules, ou questions d'un module) puis l'étape suivante. */
export async function saveStep(
  step: unknown,
  data: unknown,
  nextStep: unknown,
): Promise<StepResult> {
  const id = await userId();
  if (!id) return { ok: false, error: "unauthorized" };
  if (!isOnboardingStep(nextStep)) return { ok: false, error: "invalid" };

  let saved = true;
  if (isProfileSection(step)) {
    saved = await saveProfileSection(id, step, data);
  } else if (step === "identityDetail") {
    // Écran « précise qui tu es » : même section que les puces d'identité.
    saved = await saveProfileSection(id, "identity", data);
  } else if (step === "modules") {
    saved = await saveEnabledModules(id, data);
  } else if (isOnboardingStep(step) && moduleOfStep(step)) {
    // Toutes les réponses du module sont renvoyées à chaque écran : on enregistre l'ensemble.
    saved = await saveModuleAnswers(id, moduleOfStep(step)?.key, data);
  } else if (step !== "welcome") {
    return { ok: false, error: "invalid" };
  }
  if (!saved) return { ok: false, error: "invalid" };

  await saveOnboardingStep(id, nextStep);
  return { ok: true };
}

/** Mémorise l'étape affichée (bouton Retour), sans rien enregistrer d'autre. */
export async function goToStep(step: unknown): Promise<void> {
  const id = await userId();
  if (!id || !isOnboardingStep(step)) return;
  await saveOnboardingStep(id, step);
}

export type GenerateResult =
  | {
      ok: true;
      aiSummary: string;
      startTitle: string;
      suggestedHabits: string[];
      highlights: OnboardingHighlight[];
    }
  | { ok: false; error: AiErrorCode | "unauthorized" };

/** Contexte passé aux modules (langue et fuseau de l'utilisateur). */
async function moduleContext(id: string): Promise<ModuleContext> {
  const [locale, user] = await Promise.all([
    getLocale(),
    prisma.user.findUnique({ where: { id }, select: { timeZone: true } }),
  ]);
  return {
    userId: id,
    locale: locale === "en" ? "en" : "fr",
    timeZone: user?.timeZone && isTimeZone(user.timeZone) ? user.timeZone : defaultTimeZone,
  };
}

export async function generateMyProfile(): Promise<GenerateResult> {
  const id = await userId();
  if (!id) return { ok: false, error: "unauthorized" };
  const ctx = await moduleContext(id);
  const enabled = await enabledModules(id);
  // Les modules actifs préparent leurs données en même temps que le portrait (pas d'attente en plus).
  const moduleTasks = enabled.flatMap((key) => {
    const generate = MODULE_SERVER[key]?.onOnboardingGenerate;
    return generate ? [generate(ctx)] : [];
  });
  const [profileResult, ...moduleResults] = await Promise.allSettled([
    generateProfile(id),
    ...moduleTasks,
  ]);
  if (profileResult.status === "rejected") {
    return { ok: false, error: classifyAiError(profileResult.reason).code };
  }
  const highlights = moduleResults.flatMap((result) => {
    if (result.status === "rejected") {
      console.warn("[onboarding] module : génération impossible", result.reason);
      return [];
    }
    return result.value && "items" in result.value ? [result.value] : [];
  });
  await saveOnboardingStep(id, "reveal");
  const profile = profileResult.value;
  return {
    ok: true,
    aiSummary: profile.aiSummary,
    startTitle: profile.startTitle,
    suggestedHabits: profile.suggestedHabits,
    highlights,
  };
}

/** « C'est parti » : habitudes gardées, onboardedAt, session rafraîchie, direction l'accueil. */
export async function finishOnboarding(keptHabits: unknown): Promise<StepResult> {
  const id = await userId();
  if (!id) return { ok: false, error: "unauthorized" };
  const profile = await prisma.userProfile.findUnique({
    where: { userId: id },
    select: { aiSummary: true, rhythm: true },
  });
  if (!profile?.aiSummary) return { ok: false, error: "invalid" };
  if (!(await keepSuggestedHabits(id, keptHabits))) return { ok: false, error: "invalid" };

  // Modules actifs : finalisation idempotente (ex. Lecture : livres aimés dans la bibliothèque).
  const ctx = await moduleContext(id);
  for (const key of await enabledModules(id)) {
    try {
      await MODULE_SERVER[key]?.onOnboardingComplete?.(ctx);
    } catch (error) {
      console.warn(`[onboarding] ${key} : finalisation impossible`, error);
    }
  }

  await prisma.user.update({ where: { id }, data: { onboardedAt: new Date() } });
  // Heures du brief et du check-in déduites du rythme (modifiables sur /profile).
  await prisma.userProfile.update({
    where: { userId: id },
    data: { onboardingStep: null, ...defaultDailyTimes(readRhythm(profile.rhythm).chronotype) },
  });
  // Rafraîchit le JWT (le callback `jwt` relit onboardedAt en base).
  await unstable_update({});
  redirect("/");
}

/**
 * TEMPORAIRE (tests) : relance l'onboarding sans se déconnecter.
 * Les réponses sont conservées et préremplies ; le portrait sera régénéré à la fin.
 */
export async function restartOnboarding(): Promise<void> {
  const id = await userId();
  if (!id) redirect("/login");
  await prisma.user.update({ where: { id }, data: { onboardedAt: null } });
  await saveOnboardingStep(id, "welcome");
  // Rafraîchit le JWT : le callback `jwt` relit onboardedAt (désormais null) en base.
  await unstable_update({});
  redirect("/onboarding");
}
