import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { CookMode } from "@/modules/food/components/cook-mode";
import { getActiveMealPlan } from "@/modules/food/service";

/** Mode cuisine (plein écran). */
export default async function CookPage({ params }: { params: Promise<{ mealId: string }> }) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { mealId } = await params;
  const plan = await getActiveMealPlan(userId);
  const meal = plan?.meals.find((m) => m.id === mealId);
  if (!meal) notFound();
  return <CookMode mealId={meal.id} recipe={meal.recipe} />;
}
