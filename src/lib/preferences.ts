/**
 * Préférences d'affichage partagées serveur / client / proxy.
 * Aucune dépendance serveur ici : ce fichier est importé côté client.
 */

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = "fluid-theme";
export const PREFERENCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 an

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/** Applique le thème sur <html> : classe `dark` / `light`, rien pour `system`. */
export function applyThemeClass(root: HTMLElement, theme: Theme) {
  root.classList.remove("dark", "light");
  if (theme !== "system") root.classList.add(theme);
}
