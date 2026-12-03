"use client";

import { useTranslations } from "next-intl";

import { useCapture } from "@/components/dump/capture-provider";
import { Button } from "@/components/ui/button";
import { FluidEntity } from "@/components/ui/fluid-entity";

/** Accès au dump sur desktop (sur mobile, c'est le bouton central de la BottomNav). */
export function CaptureTrigger({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const capture = useCapture();
  if (!capture) return null;

  return (
    <Button
      variant="secondary"
      size="sm"
      aria-haspopup="dialog"
      aria-expanded={capture.isOpen}
      onClick={() => capture.openCapture()}
      className={className}
    >
      <FluidEntity size="sm" className="size-5" />
      {t("capture")}
    </Button>
  );
}
