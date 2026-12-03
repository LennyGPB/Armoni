"use client";

import { useTranslations } from "next-intl";
import { useId, useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { SparkIcon, TrashIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { proposedActionSchema, type ProfileField } from "@/lib/ai/dump/schemas";
import { CHRONOTYPES, DAILY_TIMES } from "@/lib/profile/options";
import { cn } from "@/lib/utils";

import type { DraftAction } from "./action-card";

type SuggestionCardProps = {
  draft: DraftAction;
  onChange: (draft: DraftAction) => void;
  onRemove: () => void;
};

/**
 * Carte spéciale « Je mets à jour ton profil ? ». La garder = accepter (avec la valeur
 * éventuellement corrigée), la supprimer = ignorer.
 */
export function SuggestionCard({ draft, onChange, onRemove }: SuggestionCardProps) {
  const t = useTranslations("dump");
  const tOptions = useTranslations("profile.options");
  const uid = useId();
  const valid = useMemo(() => proposedActionSchema.safeParse(draft).success, [draft]);

  const field = draft.args.field as ProfileField;
  const value = typeof draft.args.value === "string" ? draft.args.value : "";
  const reason = typeof draft.args.reason === "string" ? draft.args.reason : "";
  const fieldLabel = t(`profileFields.${field}`);

  function setValue(next: string) {
    onChange({ ...draft, args: { ...draft.args, value: next } });
  }

  const options =
    field === "chronotype"
      ? CHRONOTYPES.map((key) => ({ value: key, label: tOptions(`chronotype.${key}`) }))
      : field === "dailyTime"
        ? DAILY_TIMES.map((key) => ({ value: key, label: tOptions(`dailyTime.${key}`) }))
        : null;

  return (
    <li
      className={cn(
        "flex animate-rise flex-col gap-4 rounded-bubble border border-dashed bg-accent/6 p-4 motion-reduce:animate-none",
        valid ? "border-accent/50" : "border-danger/60",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="accent">
              <SparkIcon className="size-3.5" />
              {t("suggestionTitle")}
            </Chip>
          </div>
          {reason ? <p className="text-sm text-soft italic">{reason}</p> : null}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("deleteAction", { summary: `${fieldLabel} : ${value}` })}
          onClick={onRemove}
          className="shrink-0"
        >
          <TrashIcon />
        </Button>
      </div>

      {options ? (
        <Select
          id={`${uid}-value`}
          label={fieldLabel}
          defaultValue={value}
          options={options}
          onChange={(event) => setValue(event.target.value)}
        />
      ) : (
        <Input
          id={`${uid}-value`}
          label={fieldLabel}
          defaultValue={value}
          error={valid ? undefined : t("fieldInvalid")}
          onChange={(event) => setValue(event.target.value)}
        />
      )}
      <p className="text-xs text-muted">{t("suggestionHint")}</p>
    </li>
  );
}
