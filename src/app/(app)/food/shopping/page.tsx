import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { BackBlob } from "@/modules/budget/components/back-link";
import { ShoppingList } from "@/modules/food/components/food-controls";
import { getShopping } from "@/modules/food/service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("food.shopping");
  return { title: t("title") };
}

/** Liste de courses, par rayon, à cocher. */
export default async function ShoppingPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, items] = await Promise.all([getTranslations("food.shopping"), getShopping(userId)]);
  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <BackBlob href="/food" label={t("back")} />
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t("title")}</h1>
      </div>
      <ShoppingList items={items} />
    </div>
  );
}
