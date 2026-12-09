"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { LeafIcon } from "@/components/ui/icons";
import { ToneBlock } from "@/components/ui/tone-block";

import { applyAdjustment, dismissAdjustment } from "../actions";
import type { Adjustment } from "../adjust";

/** Suggestion d'allègement, bienveillante : Appliquer ou Ignorer (ne revient pas avant 3 semaines). */
export function AdjustCard({
  habitId,
  name,
  adjustment,
}: {
  habitId: string;
  name: string;
  adjustment: Adjustment;
}) {
  const t = useTranslations("routines.adjust");
  const router = useRouter();
  const [pending, start] = useTransition();

  function run(action: () => Promise<{ ok: boolean }>) {
    start(async () => {
      await action();
      router.refresh();
    });
  }

  const message =
    adjustment.kind === "frequency"
      ? t("frequency", { name, count: adjustment.timesPerWeek })
      : adjustment.kind === "duration"
        ? t("duration", { name, minutes: adjustment.minutes })
        : t("pause", { name });

  return (
    // Une suggestion de FLUID : bloc à la couleur de l'entité, sa bulle 3D en tête.
    <ToneBlock
      tone="entity"
      icon={LeafIcon}
      title={t("title")}
      titleId="routines-adjust"
      className="animate-rise motion-reduce:animate-none"
    >
      <div className="flex flex-col gap-3 pt-2 pb-3">
        <p className="text-sm leading-relaxed text-soft">{message}</p>
        <div className="flex gap-2 self-end">
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => run(() => dismissAdjustment(habitId))}
          >
            {t("dismiss")}
          </Button>
          <Button size="sm" loading={pending} onClick={() => run(() => applyAdjustment(habitId))}>
            {t("apply")}
          </Button>
        </div>
      </div>
    </ToneBlock>
  );
}
