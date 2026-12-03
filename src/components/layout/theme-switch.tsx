"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { updateTheme } from "@/lib/actions/preferences";
import { applyThemeClass, THEMES, type Theme } from "@/lib/preferences";

export function ThemeSwitch({ initialTheme }: { initialTheme: Theme }) {
  const t = useTranslations("settings.theme");
  const [theme, setTheme] = useState(initialTheme);
  const [, startTransition] = useTransition();

  function select(next: Theme) {
    setTheme(next);
    applyThemeClass(document.documentElement, next); // effet immédiat
    startTransition(() => updateTheme(next)); // cookie + base
  }

  return (
    <SegmentedControl
      legend={t("label")}
      name="theme"
      value={theme}
      options={THEMES.map((value) => ({ value, label: t(value) }))}
      onChange={select}
    />
  );
}
