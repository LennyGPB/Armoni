"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FluidEntity } from "@/components/ui/fluid-entity";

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
    <section className="flex animate-rise flex-col gap-4 rounded-4xl border border-module-routine/25 bg-module-routine/8 p-5 motion-reduce:animate-none">
      <div className="flex items-start gap-3.5">
        <FluidEntity size="sm" className="size-10 shrink-0" />
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg font-semibold tracking-tight">{t("title")}</h2>
          <p className="text-sm leading-relaxed text-soft">{message}</p>
        </div>
      </div>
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
    </section>
  );
}
