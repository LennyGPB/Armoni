"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { CheckIcon } from "@/components/ui/icons";
import { setAccentAction } from "@/lib/actions/progress";
import type { AccentKey } from "@/lib/progress/themes";
import { cn } from "@/lib/utils";

type Option = { key: AccentKey; level: number; unlocked: boolean };

function applyAccent(accent: AccentKey) {
  const root = document.documentElement;
  if (accent === "green") root.removeAttribute("data-accent");
  else root.setAttribute("data-accent", accent);
}

/** Thèmes d'accent : chaque pastille est un blob teinté de sa couleur ; grisée tant qu'elle est verrouillée. */
export function AccentPicker({ options, current }: { options: Option[]; current: AccentKey }) {
  const t = useTranslations("progress.rewards");
  const [selected, setSelected] = useState(current);
  const [, startTransition] = useTransition();

  const choose = (option: Option) => {
    if (!option.unlocked || option.key === selected) return;
    const previous = selected;
    setSelected(option.key);
    applyAccent(option.key);
    startTransition(async () => {
      const result = await setAccentAction(option.key);
      if (!result.ok) {
        setSelected(previous);
        applyAccent(previous);
      }
    });
  };

  return (
    // Une rangée qui défile à l'horizontale, comme les badges.
    <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pt-1 pb-2 [&::-webkit-scrollbar]:hidden">
      {options.map((option) => {
        const active = option.key === selected;
        return (
          <li key={option.key} className="w-20 shrink-0 snap-start">
            <button
              type="button"
              onClick={() => choose(option)}
              disabled={!option.unlocked}
              aria-pressed={active}
              className="group flex w-full flex-col items-center gap-2 rounded-3xl outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed"
            >
              <span
                data-accent={option.key}
                className={cn(
                  "relative grid size-14 place-items-center text-on-accent transition-[scale] duration-200 group-active:scale-90 motion-reduce:transition-none",
                  !option.unlocked && "opacity-35 grayscale",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-0 rounded-blob bg-linear-145 from-entity-pearl via-entity-tint to-entity-deep inset-shadow-relief",
                    active && "animate-blob motion-reduce:animate-none",
                  )}
                />
                <span aria-hidden className="absolute inset-[30%] rounded-full bg-accent" />
                {active ? <CheckIcon className="relative size-4" /> : null}
              </span>
              <span className="flex flex-col items-center text-center leading-tight">
                <span className={cn("text-xs font-medium", active ? "text-fg" : "text-soft")}>
                  {t(`accent.${option.key}`)}
                </span>
                <span className="text-[0.6875rem] text-muted">
                  {active
                    ? t("selected")
                    : option.unlocked
                      ? " "
                      : t("unlockAt", { level: option.level })}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
