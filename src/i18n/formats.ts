import type { Formats } from "next-intl";

/**
 * Formats nommés, utilisables partout via next-intl :
 *   format.dateTime(date, "long")  ·  format.number(12.5, "currency")
 * La locale active décide du rendu (« 25 nov. 2026 » / « Nov 25, 2026 »).
 */
export const formats = {
  dateTime: {
    short: { day: "numeric", month: "short", year: "numeric" },
    long: { weekday: "long", day: "numeric", month: "long" },
    time: { hour: "2-digit", minute: "2-digit" },
  },
  number: {
    currency: { style: "currency", currency: "EUR" },
    percent: { style: "percent", maximumFractionDigits: 0 },
    compact: { notation: "compact", maximumFractionDigits: 1 },
  },
} satisfies Formats;
