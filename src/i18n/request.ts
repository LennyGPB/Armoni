import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import {
  defaultTimeZone,
  isLocale,
  isTimeZone,
  LOCALE_COOKIE,
  negotiateLocale,
  TIME_ZONE_COOKIE,
  type Locale,
} from "./config";
import { formats } from "./formats";

/**
 * Pas de locale dans l'URL : elle vient du cookie NEXT_LOCALE,
 * posé au premier lancement (proxy, via Accept-Language),
 * puis synchronisé avec `User.locale` à la connexion et à chaque changement.
 */
export default getRequestConfig(async () => {
  const store = await cookies();
  const cookieLocale = store.get(LOCALE_COOKIE)?.value;
  // Fuseau choisi dans le profil, sinon celui détecté par le navigateur.
  const cookieTimeZone =
    store.get(`${TIME_ZONE_COOKIE}-pref`)?.value ?? store.get(TIME_ZONE_COOKIE)?.value;
  const locale: Locale = isLocale(cookieLocale)
    ? cookieLocale
    : negotiateLocale((await headers()).get("accept-language"));

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: isTimeZone(cookieTimeZone) ? cookieTimeZone : defaultTimeZone,
    formats,
  };
});
