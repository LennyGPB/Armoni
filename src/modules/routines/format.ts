import type { HabitFrequencyKey } from "./types";

type FrequencyTranslate = (
  key: "frequencyDaily" | "frequencyWeekly" | "frequencyWeekdays",
  values?: Record<string, string | number>,
) => string;

/** Jours de la semaine abrégés (1 = lundi), dans la langue de l'utilisateur. */
export function weekdayShort(day: number, locale: string): string {
  // 5 janvier 2026 : un lundi.
  return new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, 0, 4 + day)),
  );
}

/** « Tous les jours », « 3 fois par semaine », « Le lun., mer., ven. ». */
export function describeFrequency(
  habit: { frequency: HabitFrequencyKey; timesPerWeek: number | null; weekdays: number[] },
  t: FrequencyTranslate,
  locale: string,
): string {
  if (habit.frequency === "WEEKLY") return t("frequencyWeekly", { count: habit.timesPerWeek ?? 1 });
  if (habit.frequency === "WEEKDAYS")
    return t("frequencyWeekdays", {
      days: habit.weekdays.map((day) => weekdayShort(day, locale)).join(", "),
    });
  return t("frequencyDaily");
}
