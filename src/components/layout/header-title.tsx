"use client";

import { usePathname } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { MODULE_LIST } from "@/modules/registry";

import { isActivePath, NAV_ITEMS } from "./nav-items";

/** Pages hors navigation principale qui ont leur propre nom dans la barre du haut. */
const OTHER_PAGES = [
  { href: "/profile", labelKey: "profile" },
  { href: "/settings", labelKey: "settings" },
] as const;

/**
 * Nom affiché dans la barre du haut : « Bon jeudi ! » sur l'accueil, sinon le nom du module
 * (ex. « Lecture », aussi sur la fiche d'un livre) ou de la page en cours.
 */
export function HeaderTitle() {
  const t = useTranslations();
  const format = useFormatter();
  const now = useNow();
  const pathname = usePathname();

  const current = MODULE_LIST.find(
    (definition) => definition.routes && isActivePath(pathname, definition.routes.main),
  );
  if (current) return <>{t(`registry.${current.key}.name`)}</>;

  if (pathname !== "/") {
    const page = [...NAV_ITEMS, ...OTHER_PAGES].find(
      (item) => item.href !== "/" && isActivePath(pathname, item.href),
    );
    if (page) return <>{t(`nav.${page.labelKey}`)}</>;
  }
  // Accueil : le jour (fuseau de l'utilisateur, le même côté serveur et navigateur).
  if (pathname === "/")
    return <>{t("app.goodDay", { weekday: format.dateTime(now, { weekday: "long" }) })}</>;
  return <>{t("app.name")}</>;
}
