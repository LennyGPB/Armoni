import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { auth } from "@/lib/auth";
import { BudgetPage } from "@/modules/budget/components/budget-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("budget");
  return { title: t("title") };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { period } = await searchParams;
  return <BudgetPage userId={session.user.id} period={period === "month" ? "MONTH" : "WEEK"} />;
}
