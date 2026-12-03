import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { getUserClock } from "@/lib/daily/clock";
import { cn } from "@/lib/utils";

import { getFoodOverview } from "../service";
import {
  FoodPlanStarter,
  FoodPreferences,
  TonightActions,
  TonightIdeas,
  WeekChange,
} from "./food-controls";

/**
 * Page Alimentation (/food) : ce soir en grand, la semaine repas par repas, l'accès à la liste
 * de courses et aux favoris, la modification du planning et les préférences.
 */
export async function FoodPage({ userId }: { userId: string }) {
  const clock = await getUserClock(userId);
  const [t, overview, locale] = await Promise.all([
    getTranslations("food"),
    getFoodOverview(clock),
    getLocale(),
  ]);
  const dayName = (day: number) =>
    new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(
      new Date(Date.UTC(2026, 0, 4 + day)),
    );
  const tonight = overview.tonight;

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <h1 className="sr-only">{t("title")}</h1>

      {!overview.plan ? (
        <FoodPlanStarter />
      ) : (
        <>
          {!overview.current ? (
            <p className="rounded-3xl bg-module-food/10 px-5 py-3 text-sm text-soft">
              {t("stale")}
            </p>
          ) : null}

          {/* Ce soir, en grand. */}
          <section
            aria-labelledby="food-tonight"
            className="relative isolate flex flex-col gap-5 overflow-hidden rounded-4xl bg-surface p-6 inset-shadow-glass"
          >
            <span
              aria-hidden
              className="absolute -top-16 -right-16 -z-10 size-56 animate-blob rounded-blob bg-module-food/12 motion-reduce:animate-none"
            />
            <p
              id="food-tonight"
              className="text-xs font-semibold tracking-[0.2em] text-module-food uppercase"
            >
              {t("tonight.label")}
            </p>
            {tonight ? (
              <>
                <div className="flex flex-col gap-2">
                  <h2 className="font-display text-[1.875rem] leading-tight font-semibold tracking-tight">
                    {tonight.recipe.title}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-fg/6 px-3 py-1 text-sm tabular-nums">
                      {t("tonight.minutes", { count: tonight.recipe.minutes })}
                    </span>
                    {tonight.recipe.protein ? (
                      <span className="rounded-full bg-module-sport/12 px-3 py-1 text-sm text-module-sport">
                        {t("recipe.protein")}
                      </span>
                    ) : null}
                  </div>
                </div>
                {tonight.status === "PLANNED" ? (
                  <>
                    <p className="text-sm text-soft">
                      {tonight.missing.length
                        ? t("tonight.missing", { list: tonight.missing.slice(0, 5).join(", ") })
                        : t("tonight.ready")}
                    </p>
                    <TonightActions mealId={tonight.id} />
                  </>
                ) : (
                  <p className="text-soft">
                    {tonight.status === "OUT"
                      ? t("tonight.outDone")
                      : tonight.status === "COOKED"
                        ? t("tonight.cooked")
                        : t("tonight.other_done")}
                  </p>
                )}
              </>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <FluidEntity size="sm" listening className="size-11 shrink-0" />
                  <p className="font-display text-xl font-semibold">{t("tonight.none")}</p>
                </div>
                <TonightIdeas />
              </div>
            )}
          </section>

          {/* La semaine, repas par repas. */}
          <section
            aria-labelledby="food-week"
            className="flex flex-col gap-4 rounded-4xl bg-surface p-5 inset-shadow-glass"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="food-week" className="font-display text-xl font-semibold tracking-tight">
                {t("week.title")}
              </h2>
              <Link href="/food/shopping" className={SECTION_ACTION}>
                {t("links.shopping")} · {t("shoppingCount", { count: overview.toBuy })}
                <ArrowRightIcon />
              </Link>
            </div>
            <ol className="flex flex-col divide-y divide-border">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const meals = overview.plan?.meals.filter((m) => m.day === day) ?? [];
                const isToday = overview.current && day === overview.weekday;
                return (
                  <li key={day} className="flex gap-4 py-3">
                    <span
                      className={cn(
                        "w-12 shrink-0 pt-0.5 text-xs font-semibold uppercase",
                        isToday ? "text-module-food" : "text-muted",
                      )}
                    >
                      {dayName(day).slice(0, 3)}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      {meals.map((meal) => (
                        <Link
                          key={meal.id}
                          href={`/food/recipe/${meal.id}`}
                          className="group flex items-center gap-2.5 rounded-xl outline-none focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <span
                            aria-hidden
                            className={cn(
                              "size-2.5 shrink-0 rotate-45 rounded-drop",
                              meal.status === "PLANNED"
                                ? "border-2 border-module-food"
                                : "bg-module-food",
                            )}
                          />
                          <span
                            className={cn(
                              "min-w-0 flex-1 truncate",
                              meal.status === "OUT" && "text-muted line-through",
                            )}
                          >
                            {meal.recipe.title}
                          </span>
                          <span className="shrink-0 text-xs text-muted">
                            {meal.slot === "LUNCH" ? t("week.lunch") : t("week.dinner")}
                            {meal.status !== "PLANNED"
                              ? ` · ${t(`week.status.${meal.status}`)}`
                              : ""}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <nav className="flex flex-wrap gap-4">
            <Link href="/food/favorites" className={SECTION_ACTION}>
              {t("links.favorites")}
              <ArrowRightIcon />
            </Link>
          </nav>

          <WeekChange />
        </>
      )}

      <FoodPreferences
        people={overview.settings.people}
        slots={overview.settings.slots}
        likes={overview.settings.likes}
        dislikes={overview.settings.dislikes}
        groceryBudget={overview.settings.groceryBudget}
      />
    </div>
  );
}
