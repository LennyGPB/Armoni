import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { DiscoverModules, type DiscoverItem } from "@/components/modules/discover-modules";
import { ModuleCard } from "@/components/home/module-card";
import { SortableModules } from "@/components/modules/sortable-modules";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { lookupMessage } from "@/i18n/lookup";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MODULE_KEYS, MODULES } from "@/modules/registry";
import { MODULE_SERVER } from "@/modules/registry.server";
import en from "../../../../messages/en.json";
import fr from "../../../../messages/fr.json";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("modules");
  return { title: t("title") };
}

/**
 * Page Modules : les modules actifs en grandes cartes liquides (chaque module affiche ses
 * propres données), puis les modules à découvrir, activables d'un tap.
 */
export default async function ModulesPage() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const [t, tHome, localeRaw, rows] = await Promise.all([
    getTranslations("modules"),
    getTranslations("homeModules"),
    getLocale(),
    prisma.userModule.findMany({
      where: { userId, enabled: true },
      select: { key: true, position: true },
    }),
  ]);
  const locale = localeRaw === "en" ? "en" : "fr";
  const messages = locale === "en" ? en : fr;
  const name = (key: (typeof MODULE_KEYS)[number]) =>
    lookupMessage(messages, `registry.${key}.name`) ?? key;
  // Ordre choisi (glisser-déposer), puis celui du registre à égalité.
  const position = (key: (typeof MODULE_KEYS)[number]) =>
    rows.find((row) => row.key === key)?.position ?? 0;
  const active = MODULE_KEYS.filter((key) => rows.some((row) => row.key === key)).sort(
    (a, b) => position(a) - position(b),
  );
  const inactive: DiscoverItem[] = MODULE_KEYS.filter((key) => !active.includes(key)).map(
    (key) => ({
      key,
      name: name(key),
      description: lookupMessage(messages, `registry.${key}.description`) ?? "",
      soon: !MODULES[key].routes,
    }),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageBackdrop />

      {/* Titre et compteur : une seule ligne, comme l'accueil. */}
      <header className="flex items-baseline justify-between gap-3">
        <h1 className="truncate font-display text-lg font-semibold tracking-tight">{t("title")}</h1>
        <p className="shrink-0 text-sm text-muted tabular-nums">
          {t("count", { active: active.length, total: MODULE_KEYS.length })}
        </p>
      </header>

      <section aria-labelledby="modules-active" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2
            id="modules-active"
            className="text-xs font-semibold tracking-[0.2em] text-muted uppercase"
          >
            {t("active")}
          </h2>
          <Link href="/profile" className={SECTION_ACTION}>
            {t("settings")}
          </Link>
        </div>
        <SortableModules
          items={active.map((key) => {
            const HomeCard = MODULE_SERVER[key]?.HomeCard;
            return {
              key,
              name: name(key),
              card: HomeCard ? (
                <HomeCard userId={userId} locale={locale} size="lg" />
              ) : (
                <ModuleCard
                  size="lg"
                  tone={MODULES[key].tone}
                  icon={MODULES[key].icon}
                  label={name(key)}
                  title={tHome("soon")}
                  detail={tHome("soonDetail")}
                  muted
                />
              ),
            };
          })}
        />
      </section>

      {/* Tous les modules actifs : rien à découvrir, la section disparaît. */}
      {inactive.length > 0 ? (
        <section aria-labelledby="modules-discover" className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2
              id="modules-discover"
              className="text-xs font-semibold tracking-[0.2em] text-muted uppercase"
            >
              {t("discover")}
            </h2>
            <p className="text-sm text-soft">{t("discoverHint")}</p>
          </div>
          <DiscoverModules items={inactive} />
        </section>
      ) : null}
    </div>
  );
}
