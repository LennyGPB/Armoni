"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { cn } from "@/lib/utils";

import type { Recipe } from "../types";

const ROUND =
  "grid place-items-center rounded-full border border-border bg-surface transition-[scale] duration-150 outline-none active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

/** Mode cuisine : une étape à la fois, en très grand, lisible les mains occupées. */
export function CookMode({ mealId, recipe }: { mealId: string; recipe: Recipe }) {
  const t = useTranslations("food.cook");
  const [index, setIndex] = useState(-1);
  const [done, setDone] = useState(false);
  const total = recipe.steps.length;

  if (done)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <FluidEntity size="lg" listening lively />
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("doneTitle")}</h1>
        <Link href={`/food/recipe/${mealId}`} className="text-accent hover:underline">
          {t("back")}
        </Link>
      </div>
    );

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center gap-4">
        <Link
          href={`/food/recipe/${mealId}`}
          aria-label={t("close")}
          className={cn(ROUND, "size-11 shrink-0")}
        >
          <CloseIcon className="size-5" />
        </Link>
        <LiquidTube
          percent={((index + 1) / (total + 1)) * 100}
          tone="food"
          label={t("step", { current: Math.max(1, index + 1), total })}
          bounceKey={index}
        />
      </div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{recipe.title}</h1>
      <div
        key={index}
        className="flex flex-1 animate-slide-next flex-col gap-4 motion-reduce:animate-none"
      >
        {index === -1 ? (
          <>
            <p className="text-xs font-semibold tracking-[0.2em] text-module-food uppercase">
              {t("ingredients")}
            </p>
            <ul className="flex flex-col gap-2 text-xl">
              {recipe.ingredients.map((i) => (
                <li key={i.name} className="flex items-baseline gap-3">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rotate-45 rounded-drop bg-module-food"
                  />
                  <span>
                    {i.quantity ? `${i.quantity}${i.unit ? ` ${i.unit}` : ""} · ` : ""}
                    {i.name}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="text-xs font-semibold tracking-[0.2em] text-module-food uppercase">
              {t("step", { current: index + 1, total })}
            </p>
            <p className="font-display text-[1.75rem] leading-snug font-medium">
              {recipe.steps[index]}
            </p>
          </>
        )}
      </div>
      <div className="mt-auto flex items-center gap-3">
        <button
          type="button"
          aria-label={t("previous")}
          disabled={index < 0}
          onClick={() => setIndex(index - 1)}
          className={cn(ROUND, "size-14 shrink-0 disabled:opacity-30")}
        >
          <ArrowLeftIcon className="size-6" />
        </button>
        {index < total - 1 ? (
          <button
            type="button"
            onClick={() => setIndex(index + 1)}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-accent font-display text-lg font-semibold text-on-accent inset-shadow-button active:scale-[0.98]"
          >
            {t("next")}
            <ArrowRightIcon className="size-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setDone(true)}
            className="flex h-14 flex-1 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-on-accent inset-shadow-button active:scale-[0.98]"
          >
            {t("done")}
          </button>
        )}
      </div>
    </div>
  );
}
