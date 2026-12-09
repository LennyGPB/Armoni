import { connection } from "next/server";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeSwitch } from "@/components/layout/theme-switch";
import {
  ModulesPanel,
  PortraitCard,
  ProfileBlock,
  ProfileSections,
  SuggestionsPanel,
  type SuggestionView,
} from "@/components/profile/profile-sections";
import { DailyTimesField } from "@/components/profile/daily-times-field";
import { AccentPicker } from "@/components/progress/accent-picker";
import { TimeZoneField } from "@/components/profile/profile-sections";
import { Card, CardDescription } from "@/components/ui/card";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { SubmitButton } from "@/components/ui/submit-button";
import { defaultTimeZone, isTimeZone } from "@/i18n/config";
import { signOutAction } from "@/lib/actions/auth";
import { restartOnboarding } from "@/lib/actions/onboarding";
import { PROFILE_FIELDS } from "@/lib/ai/dump/schemas";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncProgress } from "@/lib/progress/service";
import { ACCENTS } from "@/lib/progress/themes";
import { cn } from "@/lib/utils";
import { isTheme, THEME_COOKIE } from "@/lib/preferences";
import { IDENTITIES, isKnownOption, readRhythm } from "@/lib/profile/options";
import { MODULE_KEYS, readRoutinesSettings, type ModuleAnswers } from "@/modules/registry";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profilePage");
  return { title: t("title") };
}

const TIME_ZONES = Intl.supportedValuesOf("timeZone");

export default async function ProfilePage() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const [t, tDaily, tRewards, progress, store, user] = await Promise.all([
    getTranslations("profilePage"),
    getTranslations("daily.times"),
    getTranslations("progress.rewards"),
    syncProgress(userId),
    cookies(),
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        email: true,
        timeZone: true,
        profile: true,
        modules: { select: { key: true, enabled: true, settings: true } },
        habits: {
          where: { status: { not: "ARCHIVED" } },
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true },
        },
        profileSuggestions: {
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
          select: { id: true, field: true, proposedValue: true, reason: true },
        },
      },
    }),
  ]);

  const themeCookie = store.get(THEME_COOKIE)?.value;
  const profile = user.profile;
  const modules = MODULE_KEYS.map((key) => {
    const row = user.modules.find((module) => module.key === key);
    const settings = row?.settings;
    return {
      key,
      enabled: row?.enabled ?? false,
      answers:
        key !== "ROUTINES" && typeof settings === "object" && settings && !Array.isArray(settings)
          ? (settings as ModuleAnswers)
          : {},
    };
  });
  const routines = readRoutinesSettings(
    user.modules.find((module) => module.key === "ROUTINES")?.settings,
  );
  const suggestions: SuggestionView[] = user.profileSuggestions.flatMap((s) => {
    const field = PROFILE_FIELDS.find((f) => f === s.field);
    return field && typeof s.proposedValue === "string"
      ? [{ id: s.id, field, value: s.proposedValue, reason: s.reason }]
      : [];
  });

  return (
    <div className="flex flex-col gap-10">
      <header className="flex items-center gap-5">
        <FluidEntity size="md" />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {t("title")}
          </h1>
          {profile?.startTitle ? (
            <p className="font-display text-lg font-medium text-accent">{profile.startTitle}</p>
          ) : null}
        </div>
      </header>

      <PortraitCard aiSummary={profile?.aiSummary ?? null} />

      {suggestions.length > 0 ? (
        <ProfileBlock title={t("suggestions")} hint={t("suggestionsHint")}>
          <SuggestionsPanel suggestions={suggestions} />
        </ProfileBlock>
      ) : null}

      <ProfileSections
        initial={{
          identity: {
            identityTags: (profile?.identityTags ?? []).filter((tag) =>
              isKnownOption(IDENTITIES, tag),
            ),
            identity: profile?.identity ?? null,
          },
          aspirations: profile?.aspirations ?? [],
          interests: profile?.interests ?? [],
          rhythm: readRhythm(profile?.rhythm),
          tone: profile?.tone ?? "BUDDY",
        }}
      />

      <ProfileBlock title={t("modules")} hint={t("modulesHint")}>
        <ModulesPanel
          modules={modules}
          habits={user.habits}
          suggestedHabits={routines.suggestedHabits}
        />
      </ProfileBlock>

      <ProfileBlock title={tDaily("title")} hint={tDaily("hint")}>
        <DailyTimesField
          briefTime={profile?.briefTime ?? "08:00"}
          checkinTime={profile?.checkinTime ?? "22:30"}
        />
        <Link href="/briefs" className={cn(SECTION_ACTION, "self-start")}>
          {tDaily("pastBriefs")}
          <ArrowRightIcon />
        </Link>
      </ProfileBlock>

      {/* Thèmes : débloqués avec les niveaux (page Progression). */}
      <ProfileBlock title={tRewards("title")} hint={tRewards("hint")}>
        <AccentPicker
          current={progress.accent}
          options={ACCENTS.map((accent) => ({
            key: accent.key,
            level: accent.level,
            unlocked: accent.level <= progress.level,
          }))}
        />
      </ProfileBlock>

      <ProfileBlock title={t("preferences")}>
        <Card className="flex flex-col gap-6">
          <ThemeSwitch initialTheme={isTheme(themeCookie) ? themeCookie : "system"} />
          <LocaleSwitch />
          <TimeZoneField
            value={user.timeZone && isTimeZone(user.timeZone) ? user.timeZone : defaultTimeZone}
            zones={TIME_ZONES}
          />
        </Card>
      </ProfileBlock>

      <ProfileBlock title={t("account")}>
        <Card className="flex flex-col gap-4">
          {user.email ? (
            <CardDescription>{t("signedInAs", { email: user.email })}</CardDescription>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {/* TEMPORAIRE : bouton de test, à retirer avant la mise en production. */}
            <form action={restartOnboarding}>
              <SubmitButton variant="secondary">{t("restartOnboarding")}</SubmitButton>
            </form>
            <form action={signOutAction}>
              <SubmitButton variant="ghost">{t("signOut")}</SubmitButton>
            </form>
          </div>
        </Card>
      </ProfileBlock>
    </div>
  );
}
