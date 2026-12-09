"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";

import { BlobPlus } from "@/components/ui/blob-plus";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { SparkIcon } from "@/components/ui/icons";
import { ToneBlock } from "@/components/ui/tone-block";
import { cn } from "@/lib/utils";

import { createHabit, suggestHabitIdeas } from "../actions";
import type { HabitIdea } from "../ai/ideas";
import { describeFrequency } from "../format";

/** Aucune habitude : 3 propositions de l'IA, ajoutées d'un tap (le « + » en goutte). */
export function HabitIdeas() {
  const t = useTranslations("routines");
  const locale = useLocale();
  const router = useRouter();
  const [ideas, setIdeas] = useState<HabitIdea[] | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [loading, startLoading] = useTransition();
  const [, startAdding] = useTransition();
  const started = useRef(false);

  function load() {
    startLoading(async () => setIdeas(await suggestHabitIdeas()));
  }

  // Une seule fois (le Strict Mode rejoue les effets en dev : un appel IA coûte).
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load();
  }, []);

  function add(idea: HabitIdea) {
    setAdded((current) => new Set(current).add(idea.name));
    startAdding(async () => {
      await createHabit(idea);
      router.refresh();
    });
  }

  return (
    // Bloc de la D.A. : bordure à la couleur du module, sa bulle 3D ; les idées en lignes.
    <ToneBlock tone="routine" icon={SparkIcon} title={t("ideas.title")} titleId="routines-ideas">
      <p className="pt-1 text-sm text-soft">{t("ideas.hint")}</p>

      {loading || ideas === null ? (
        <div role="status" className="flex items-center gap-5 py-5">
          <FluidEntity size="md" lively className="shrink-0" />
          <p className="font-display text-lg leading-snug font-semibold tracking-tight text-soft">
            {t("ideas.loading")}
          </p>
        </div>
      ) : ideas.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-4">
          <p className="text-sm text-soft">{t("ideas.failed")}</p>
          <button
            type="button"
            onClick={load}
            className="text-sm font-medium text-accent hover:underline"
          >
            {t("ideas.retry")}
          </button>
        </div>
      ) : (
        <ul className="mt-2 flex flex-col divide-y divide-border">
          {ideas.map((idea, index) => {
            const done = added.has(idea.name);
            return (
              <li
                key={idea.name}
                className={cn(
                  "animate-rise [animation-fill-mode:backwards] motion-reduce:animate-none",
                  ["", "[animation-delay:80ms]", "[animation-delay:160ms]"][index],
                )}
              >
                <button
                  type="button"
                  disabled={done}
                  aria-label={
                    done
                      ? t("ideas.added", { name: idea.name })
                      : t("ideas.add", { name: idea.name })
                  }
                  onClick={() => add(idea)}
                  className="group flex w-full items-center gap-4 py-4 text-left transition-[scale,opacity] duration-200 outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-display text-lg leading-tight font-semibold tracking-tight">
                      {idea.name}
                    </span>
                    <span className="text-sm text-muted">
                      {[
                        describeFrequency(idea, (key, values) => t(key, values), locale),
                        idea.moment ? t(`moments.${idea.moment}`) : null,
                        idea.targetMinutes ? t("minutes", { count: idea.targetMinutes }) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {idea.aspiration ? (
                      <span className="mt-1 self-start rounded-full bg-module-routine/12 px-2.5 py-0.5 text-xs font-medium text-module-routine">
                        {t("detail.linkedTo", { aspiration: idea.aspiration })}
                      </span>
                    ) : null}
                  </span>
                  <BlobPlus className="group-hover:rotate-90" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </ToneBlock>
  );
}
