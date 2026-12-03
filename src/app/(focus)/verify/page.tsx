import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FluidEntity } from "@/components/ui/fluid-entity";

export default async function VerifyPage() {
  const t = await getTranslations("auth.verify");

  return (
    <Card size="lg" className="flex w-full flex-col items-center gap-6 text-center">
      <FluidEntity size="lg" />
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-soft">{t("body")}</p>
        <p className="text-sm text-muted">{t("hint")}</p>
      </div>
      <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
        {t("back")}
      </Link>
    </Card>
  );
}
