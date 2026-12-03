import { LOCALE_COOKIE, locales, TIME_ZONE_COOKIE } from "@/i18n/config";
import { THEME_COOKIE } from "@/lib/preferences";
import { ACCENT_COOKIE, ACCENTS } from "@/lib/progress/themes";

/**
 * Exécuté pendant le parsing du HTML, avant le premier paint :
 * pose `class="dark|light"` et `lang` sur <html> à partir des cookies.
 * → pas de flash de thème, et le layout racine reste statique (Cache Components).
 * Aucun cookie de thème = mode système, géré en CSS par `color-scheme`.
 * Pose aussi `data-accent` (thème débloqué par niveau) depuis son cookie.
 * Mémorise aussi le fuseau du navigateur (dates relatives du dump, formatage).
 */
const script = `(function(){try{var d=document.documentElement,c=document.cookie,t=c.match(/(?:^|; )${THEME_COOKIE}=(light|dark)(?:;|$)/),l=c.match(/(?:^|; )${LOCALE_COOKIE}=(${locales.join("|")})(?:;|$)/);if(t)d.classList.add(t[1]);var a=c.match(/(?:^|; )${ACCENT_COOKIE}=(${ACCENTS.map((x) => x.key).join("|")})(?:;|$)/);if(a&&a[1]!=="green")d.setAttribute("data-accent",a[1]);if(l)d.lang=l[1];var z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z&&c.indexOf("${TIME_ZONE_COOKIE}="+encodeURIComponent(z))<0)document.cookie="${TIME_ZONE_COOKIE}="+encodeURIComponent(z)+";path=/;max-age=31536000;samesite=lax"}catch(e){}})()`;

export function PreferenceScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
