import type messages from "../../messages/fr.json";
import type { Locale } from "@/i18n/config";
import type { formats } from "@/i18n/formats";

// Typage strict des clés de traduction et des formats.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
    Formats: typeof formats;
  }
}
