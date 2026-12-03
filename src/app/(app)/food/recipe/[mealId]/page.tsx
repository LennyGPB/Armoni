import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { StatTile } from "@/components/ui/info-group";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BackBlob } from "@/modules/budget/components/back-link";
import { RecipeActions } from "@/modules/food/components/food-controls";
import { getActiveMealPlan } from "@/modules/food/service";

/** Fiche recette : ingrédients, étapes, temps, favori, déplacement, mode cuisine. */
export default async function RecipePage({ params }: { params: Promise<{ mealId: string }> }) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { mealId } = await params;
  const [t, plan] = await Promise.all([getTranslations("food.recipe"), getActiveMealPlan(userId)]);
  const meal = plan?.meals.find((m) => m.id === mealId);
  if (!meal) notFound();
  const favorite = await prisma.favoriteRecipe.findFirst({
    where: { userId, title: meal.recipe.title },
    select: { id: true },
  });
  const r = meal.recipe;
  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <BackBlob href="/food" label={t("back")} />
      </div>
      <h1 className="font-display text-[2rem] leading-[1.05] font-semibold tracking-tight text-balance">
        {r.title}
      </h1>
      <div className="grid grid-cols-2 gap-3">
        <StatTile value={t("minutes", { count: r.minutes })} label={t("time")} />
        <StatTile value={t("servings", { count: r.servings })} label={t("for")} />
      </div>
      <Link
        href={`/food/cook/${meal.id}`}
        className="flex h-14 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-on-accent inset-shadow-button transition-[scale] active:scale-[0.98]"
      >
        {t("cook")}
      </Link>
      <section className="flex flex-col gap-3 rounded-4xl bg-surface p-5 inset-shadow-glass">
        <h2 className="font-display text-lg font-semibold tracking-tight">{t("ingredients")}</h2>
        <ul className="flex flex-col divide-y divide-border">
          {r.ingredients.map((i) => (
            <li key={i.name} className="flex items-baseline justify-between gap-3 py-2">
              <span>{i.name}</span>
              <span className="text-sm text-muted tabular-nums">
                {i.quantity ? `${i.quantity}${i.unit ? ` ${i.unit}` : ""}` : (i.unit ?? "")}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">{t("steps")}</h2>
        <ol className="flex flex-col gap-3">
          {r.steps.map((step, index) => (
            <li key={index} className="flex gap-4 rounded-3xl bg-surface p-4 inset-shadow-glass">
              <span className="font-display text-xl font-semibold text-module-food tabular-nums">
                {index + 1}
              </span>
              <p className="leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>
      <RecipeActions mealId={meal.id} day={meal.day} recipe={r} favorite={Boolean(favorite)} />
    </div>
  );
}
