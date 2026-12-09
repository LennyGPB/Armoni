"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import { FluidEntity } from "@/components/ui/fluid-entity";

import { generatePlanAction } from "../actions";

/** Pas encore de programme : on le génère, l'entité ondule pendant l'attente. */
export function PlanStarter() {
  const t = useTranslations("sport.empty");
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  function generate() {
    setFailed(false);
    start(async () => {
      const result = await generatePlanAction(null);
      if (!result.ok) setFailed(true);
      router.refresh();
    });
  }

  return (
    <section className="flex flex-col items-center gap-6 rounded-4xl border border-module-sport/30 px-6 py-10 text-center">
      <FluidEntity size="lg" listening lively={pending} />
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          {pending ? t("generating") : t("title")}
        </h2>
        {!pending ? <p className="text-soft">{t("body")}</p> : null}
      </div>
      {failed ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("failed")}
        </p>
      ) : null}
      {!pending ? <AddActionButton label={t("cta")} onClick={generate} /> : null}
    </section>
  );
}
