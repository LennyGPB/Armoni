export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

/** Nom de cookie standard de next-intl. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Fuseau par défaut, si le navigateur n'a pas encore donné le sien. */
export const defaultTimeZone = "Europe/Paris";

/** Fuseau IANA du navigateur, posé par le script de préférences à chaque chargement. */
export const TIME_ZONE_COOKIE = "fluid-tz";

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || !value || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * Choisit la meilleure locale à partir de l'en-tête Accept-Language
 * (ex. "en-US,en;q=0.9,fr;q=0.8"). Utilisé au premier lancement.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return defaultLocale;

  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      const quality = q ? Number.parseFloat(q.trim().slice(2)) : 1;
      return {
        lang: tag.toLowerCase().split("-")[0],
        quality: Number.isNaN(quality) ? 0 : quality,
      };
    })
    .filter((entry) => entry.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { lang } of ranked) {
    if (isLocale(lang)) return lang;
  }
  return defaultLocale;
}
