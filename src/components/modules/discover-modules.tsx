"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { BlobPlus } from "@/components/ui/blob-plus";
import { toggleModule } from "@/lib/actions/profile";
import { cn } from "@/lib/utils";
import type { ModuleKey } from "@/modules/keys";
import { MODULES } from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

export type DiscoverItem = {
  key: ModuleKey;
  name: string;
  description: string;
  /** Module pas encore développé : activable, mais sa carte dira « Bientôt ». */
  soon: boolean;
};

/** Modules inactifs : une ligne par module, activable d'un tap (le « + » en goutte). */
export function DiscoverModules({ items }: { items: DiscoverItem[] }) {
  const t = useTranslations("modules");
  const router = useRouter();
  const [pendingKey, setPendingKey] = useState<ModuleKey | null>(null);
  const [error, setError] = useState(false);
  const [, start] = useTransition();

  function enable(key: ModuleKey) {
    setError(false);
    setPendingKey(key);
    start(async () => {
      const result = await toggleModule(key, true);
      setPendingKey(null);
      if (!result.ok) setError(true);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => {
          const colors = MODULE_TONE_CLASSES[MODULES[item.key].tone];
          const Icon = MODULES[item.key].icon;
          return (
            <li
              key={item.key}
              className={cn(
                "animate-rise [animation-fill-mode:backwards] motion-reduce:animate-none",
                [
                  "",
                  "[animation-delay:60ms]",
                  "[animation-delay:120ms]",
                  "[animation-delay:180ms]",
                  "[animation-delay:240ms]",
                ][Math.min(index, 4)],
              )}
            >
              <button
                type="button"
                disabled={pendingKey !== null}
                aria-label={t("enable", { name: item.name })}
                onClick={() => enable(item.key)}
                className="group flex w-full items-center gap-4 rounded-4xl bg-surface p-4 pr-3 text-left inset-shadow-glass transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] disabled:cursor-wait motion-reduce:transition-none"
              >
                <span
                  className={cn("relative grid size-12 shrink-0 place-items-center", colors.text)}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 animate-blob rounded-blob motion-reduce:animate-none",
                      colors.soft,
                      [
                        "",
                        "[animation-delay:-2s]",
                        "[animation-delay:-4s]",
                        "[animation-delay:-5s]",
                      ][index % 4],
                    )}
                  />
                  <Icon className="relative size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-2">
                    <span className="font-display text-lg font-semibold tracking-tight">
                      {item.name}
                    </span>
                    {item.soon ? (
                      <span className="rounded-full bg-fg/6 px-2 py-0.5 text-xs font-medium text-muted">
                        {t("soonBadge")}
                      </span>
                    ) : null}
                  </span>
                  <span className="line-clamp-2 text-sm text-muted">{item.description}</span>
                </span>
                <BlobPlus
                  className={cn(
                    "group-hover:rotate-90",
                    pendingKey === item.key && "animate-pulse motion-reduce:animate-none",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
      {error ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("error")}
        </p>
      ) : null}
    </div>
  );
}
