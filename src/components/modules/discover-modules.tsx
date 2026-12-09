"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { ModuleIcon3D } from "@/components/home/module-icon-3d";
import { BlobAction } from "@/components/ui/blob-check";
import { PlusIcon } from "@/components/ui/icons";
import { toggleModule } from "@/lib/actions/profile";
import { cn } from "@/lib/utils";
import type { ModuleKey } from "@/modules/keys";
import { MODULES } from "@/modules/registry";

export type DiscoverItem = {
  key: ModuleKey;
  name: string;
  description: string;
  /** Module pas encore développé : activable, mais sa carte dira « Bientôt ». */
  soon: boolean;
};

/** Modules inactifs : une ligne par module (bulle 3D, nom, description), activable d'un tap. */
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
          const def = MODULES[item.key];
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
                className="group flex w-full items-center gap-4 rounded-4xl border border-fg/12 py-3 pr-3 pl-3.5 text-left transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait motion-reduce:transition-none"
              >
                <ModuleIcon3D tone={def.tone} icon={def.icon} className="size-12 shrink-0" />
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
                  <span className="line-clamp-2 text-sm leading-snug text-muted">
                    {item.description}
                  </span>
                </span>
                <BlobAction
                  tone={def.tone}
                  icon={PlusIcon}
                  className={cn(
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
