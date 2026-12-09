import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { OutlineNeckX } from "@/components/daily/liquid-neck";
import { LeafIcon, ListIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { BLOCK_TONES, LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { cn } from "@/lib/utils";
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
      {/* Temps et portions : deux pastilles à bordure, reliées par un col liquide. */}
      <div className="flex items-center">
        <RecipeStat value={t("minutes", { count: r.minutes })} label={t("time")} />
        <OutlineNeckX />
        <RecipeStat value={t("servings", { count: r.servings })} label={t("for")} />
      </div>
      <Link
        href={`/food/cook/${meal.id}`}
        className="flex h-14 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-on-accent inset-shadow-button transition-[scale] active:scale-[0.98]"
      >
        {t("cook")}
      </Link>
      <div className="flex flex-col">
        <LinkedBlocks>
          <ToneBlock
            tone="food"
            icon={LeafIcon}
            title={t("ingredients")}
            titleId="recipe-ingredients"
          >
            <ul className="mt-1 flex flex-col divide-y divide-border">
              {r.ingredients.map((i) => (
                <li key={i.name} className="flex items-baseline justify-between gap-3 py-2.5">
                  <span>{i.name}</span>
                  <span className="text-sm text-muted tabular-nums">
                    {i.quantity ? `${i.quantity}${i.unit ? ` ${i.unit}` : ""}` : (i.unit ?? "")}
                  </span>
                </li>
              ))}
            </ul>
          </ToneBlock>
          <ToneBlock tone="food" icon={ListIcon} title={t("steps")} titleId="recipe-steps">
            <ol className="mt-1 flex flex-col divide-y divide-border">
              {r.steps.map((step, index) => (
                <li key={index} className="flex gap-4 py-3">
                  <span className="w-5 shrink-0 font-display text-xl leading-snug font-semibold text-module-food tabular-nums">
                    {index + 1}
                  </span>
                  <p className="leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </ToneBlock>
        </LinkedBlocks>
      </div>
      <RecipeActions mealId={meal.id} day={meal.day} recipe={r} favorite={Boolean(favorite)} />
    </div>
  );
}

/** Une donnée de la recette (temps, portions) : bordure aux couleurs du module, sans fond. */
function RecipeStat({ value, label }: { value: string; label: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-0.5 rounded-3xl border px-4 py-3",
        BLOCK_TONES.food.border,
      )}
    >
      <span className="font-display text-2xl leading-tight font-semibold tracking-tight tabular-nums">
        {value}
      </span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}
