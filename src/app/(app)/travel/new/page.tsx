import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { BackBlob } from "@/modules/budget/components/back-link";
import { getMainCurrency } from "@/modules/budget/service";
import { DestinationAssistant } from "@/modules/travel/components/travel-controls";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("travel.assistant");
  return { title: t("title") };
}

/** Assistant « trouver une destination » : quelques questions, puis 3 propositions. */
export default async function NewTripPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, currency] = await Promise.all([
    getTranslations("travel.assistant"),
    getMainCurrency(userId),
  ]);
  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <BackBlob href="/travel" label={t("back")} />
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t("title")}</h1>
      </div>
      <DestinationAssistant currency={currency} />
    </div>
  );
}
