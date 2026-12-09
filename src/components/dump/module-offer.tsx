"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { ModuleIcon3D } from "@/components/home/module-icon-3d";
import { BlobAction } from "@/components/ui/blob-check";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { toggleModule } from "@/lib/actions/profile";
import type { ModuleSuggestion } from "@/lib/ai/dump/run";
import type { ModuleKey } from "@/modules/keys";
import { MODULES } from "@/modules/registry";

/**
 * Ce que l'utilisateur a dit relève d'un module éteint : une ligne par module,
 * qui ouvre une modale pour l'activer. Une fois activé, `onEnabled` relance le rangement.
 */
export function ModuleOffers({
  suggestions,
  onEnabled,
}: {
  suggestions: ModuleSuggestion[];
  onEnabled: (key: ModuleKey) => void;
}) {
  const t = useTranslations("dump.moduleOffer");
  const tRegistry = useTranslations("registry");
  const [openKey, setOpenKey] = useState<ModuleKey | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  const open = suggestions.find((s) => s.module === openKey) ?? null;

  function enable(key: ModuleKey) {
    setFailed(false);
    start(async () => {
      const result = await toggleModule(key, true);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      setOpenKey(null);
      onEnabled(key);
    });
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {suggestions.map((suggestion) => {
          const def = MODULES[suggestion.module];
          const name = tRegistry(`${suggestion.module}.name`);
          return (
            <li key={suggestion.module}>
              <button
                type="button"
                onClick={() => setOpenKey(suggestion.module)}
                aria-label={t("open", { name })}
                className="group flex w-full items-center gap-4 rounded-4xl border border-fg/12 py-3 pr-3 pl-3.5 text-left transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
              >
                <ModuleIcon3D tone={def.tone} icon={def.icon} className="size-12 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="line-clamp-2 text-sm text-soft">« {suggestion.excerpt} »</span>
                  <span className="font-display font-semibold">{t("belongs", { name })}</span>
                </span>
                <BlobAction tone={def.tone} icon={PlusIcon} />
              </button>
            </li>
          );
        })}
      </ul>

      <Sheet
        open={open !== null}
        onClose={() => {
          if (!pending) setOpenKey(null);
        }}
        title={open ? tRegistry(`${open.module}.name`) : ""}
        busy={pending}
        footer={
          open ? (
            <>
              <Button variant="ghost" size="lg" onClick={() => setOpenKey(null)} disabled={pending}>
                {t("later")}
              </Button>
              <Button
                size="lg"
                onClick={() => enable(open.module)}
                loading={pending}
                className="sm:min-w-44"
              >
                {t("enable")}
              </Button>
            </>
          ) : null
        }
      >
        {open ? (
          <div className="flex flex-col items-center gap-5 py-4 text-center">
            <ModuleIcon3D
              tone={MODULES[open.module].tone}
              icon={MODULES[open.module].icon}
              className="size-24"
            />
            <p className="max-w-sm text-pretty text-soft">
              {tRegistry(`${open.module}.description`)}
            </p>
            <p className="text-sm text-muted">{t("hint")}</p>
            {failed ? (
              <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
                {t("error")}
              </p>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
