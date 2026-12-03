"use client";

import { useLocale } from "next-intl";
import { useLayoutEffect } from "react";

import { applyThemeClass, isTheme, THEME_COOKIE } from "@/lib/preferences";

function readThemeCookie() {
  const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  const value = match?.[1];
  return isTheme(value) ? value : "system";
}

/**
 * Complète PreferenceScript côté React :
 * - garde `lang` à jour quand la langue change sans rechargement ;
 * - réapplique le thème si React réinitialise <html> (remontage Strict Mode en dev).
 */
export function PreferenceSync() {
  const locale = useLocale();

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useLayoutEffect(() => {
    applyThemeClass(document.documentElement, readThemeCookie());
  }, []);

  return null;
}
