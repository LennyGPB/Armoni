import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { FluidEntity } from "@/components/ui/fluid-entity";

type PagePlaceholderProps = {
  title: string;
  description: string;
};

/** Gabarit des pages pas encore construites (Phase 1). */
export async function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  const t = await getTranslations("placeholder");

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
      <Card size="lg" className="flex flex-col items-start gap-5">
        <FluidEntity size="sm" />
        <p className="text-soft">{description}</p>
        <Chip tone="accent">{t("soon")}</Chip>
      </Card>
    </div>
  );
}
