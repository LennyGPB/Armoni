import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { auth } from "@/lib/auth";
import { TravelPage } from "@/modules/travel/components/travel-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("travel");
  return { title: t("title") };
}

export default async function Page() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return <TravelPage userId={session.user.id} />;
}
