"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import type { CheckinStep } from "@/lib/daily/checkin";

import { CheckinSheet } from "./checkin-sheet";

/** Le soir, à la place du programme : invitation au check-in (ouverte d'office via `?checkin=1`). */
export function CheckinCta({ steps, autoOpen }: { steps: CheckinStep[]; autoOpen: boolean }) {
  const t = useTranslations("daily.checkin");
  const [open, setOpen] = useState(autoOpen);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-semibold tracking-tight">{t("ctaTitle")}</h2>
        <p className="text-sm text-soft">{t("ctaBody")}</p>
      </div>
      <AddActionButton label={t("start")} onClick={() => setOpen(true)} className="sm:self-start" />
      <CheckinSheet open={open} onClose={() => setOpen(false)} steps={steps} />
    </div>
  );
}
