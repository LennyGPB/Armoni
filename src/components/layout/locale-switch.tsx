"use client";

import { useLocale, useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { locales, type Locale } from "@/i18n/config";
import { updateLocale } from "@/lib/actions/preferences";

export function LocaleSwitch() {
  const t = useTranslations("settings.language");
  const locale = useLocale();
  const [optimisticLocale, setOptimisticLocale] = useOptimistic(locale);
  const [, startTransition] = useTransition();

  function select(next: Locale) {
    startTransition(async () => {
      setOptimisticLocale(next);
      await updateLocale(next); // la réponse de l'action contient déjà l'UI traduite
    });
  }

  return (
    <SegmentedControl
      legend={t("label")}
      name="locale"
      value={optimisticLocale}
      options={locales.map((value) => ({ value, label: t(value) }))}
      onChange={select}
    />
  );
}
