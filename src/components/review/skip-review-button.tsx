"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { skipReviewAction } from "@/lib/actions/review";

/** Passer la revue depuis l'accueil (avec confirmation) ; elle reste dans l'historique. */
export function SkipReviewButton({ week, label }: { week: string; label: string }) {
  const t = useTranslations("review");
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!confirm)
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>
        {label}
      </Button>
    );
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-soft">{t("skipConfirm")}</span>
      <Button
        size="sm"
        variant="secondary"
        loading={isPending}
        onClick={() =>
          startTransition(async () => {
            await skipReviewAction(week);
            router.refresh();
          })
        }
      >
        {t("skipYes")}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
        {t("cancel")}
      </Button>
    </div>
  );
}
