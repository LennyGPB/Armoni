"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { TrashIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

import { setHabitStatus } from "../actions";

const ICON_BUTTON =
  "grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors outline-none hover:bg-fg/6 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&_svg]:size-4";

/**
 * Supprimer une habitude depuis la liste : la corbeille, puis « Supprimer ? Oui / Non » sur place.
 * L'habitude est archivée (son historique et l'XP gagnée restent).
 */
export function HabitDelete({ habitId, name }: { habitId: string; name: string }) {
  const t = useTranslations("routines");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  if (!confirming)
    return (
      <button
        type="button"
        aria-label={t("delete", { name })}
        onClick={() => setConfirming(true)}
        className={ICON_BUTTON}
      >
        <TrashIcon />
      </button>
    );

  return (
    <div
      role="group"
      aria-label={t("delete", { name })}
      className="flex shrink-0 items-center gap-1"
    >
      <button
        type="button"
        autoFocus
        disabled={pending}
        onClick={() =>
          start(async () => {
            await setHabitStatus(habitId, "ARCHIVED");
            router.refresh();
          })
        }
        className={cn(
          "h-9 rounded-full bg-danger/12 px-3.5 text-sm font-medium text-danger transition-opacity outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger",
          pending && "animate-pulse opacity-60",
        )}
      >
        {t("deleteYes")}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirming(false)}
        className="h-9 rounded-full px-3 text-sm text-muted outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
      >
        {t("deleteNo")}
      </button>
    </div>
  );
}
