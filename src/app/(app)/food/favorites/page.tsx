import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { StarIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { BackBlob } from "@/modules/budget/components/back-link";
import { UseFavorite } from "@/modules/food/components/food-controls";
import { getFoodOverview } from "@/modules/food/service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("food.favorites");
  return { title: t("title") };
}

/** Recettes favorites, à remettre au menu de ce soir. */
export default async function FavoritesPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, overview] = await Promise.all([
    getTranslations("food.favorites"),
    getUserClock(userId).then(getFoodOverview),
  ]);
  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <BackBlob href="/food" label={t("back")} />
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t("title")}</h1>
      </div>
      {overview.favorites.length === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}
      {overview.favorites.length > 0 ? (
        <ToneBlock
          tone="food"
          icon={StarIcon}
          title={t("title")}
          titleId="food-favorites"
          aside={
            <span className="text-xs font-semibold text-module-food tabular-nums">
              {overview.favorites.length}
            </span>
          }
        >
          <ul className="mt-1 flex flex-col divide-y divide-border">
            {overview.favorites.map((f) => (
              <li key={f.id} className="flex items-center gap-4 py-3">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="font-display text-lg font-semibold tracking-tight">{f.title}</p>
                  <p className="text-sm text-muted">{t("minutes", { count: f.recipe.minutes })}</p>
                </div>
                {overview.tonight ? (
                  <UseFavorite favoriteId={f.id} mealId={overview.tonight.id} />
                ) : null}
              </li>
            ))}
          </ul>
        </ToneBlock>
      ) : null}
    </div>
  );
}
