import { cn } from "@/lib/utils";

import type { DayStatus } from "../streak";

/**
 * Calendrier en gouttes, en colonnes de 7 jours : pleine = réussi, contour = joker utilisé,
 * vide = raté, à peine visible = jour non prévu ou en pause, pointillé = aujourd'hui à faire.
 */
export function HabitCalendar({
  days,
  label,
  size = "sm",
}: {
  days: { day: string; status: DayStatus }[];
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <ol
      aria-label={label}
      className={cn(
        "grid grid-flow-col grid-rows-7 justify-start",
        size === "sm" ? "gap-1.5" : "gap-2",
      )}
    >
      {days.map(({ day, status }) => (
        <li key={day} title={day} className="grid place-items-center">
          <span
            aria-hidden
            className={cn(
              "block rotate-45 rounded-drop",
              size === "sm" ? "size-3" : "size-3.5",
              status === "done" && "bg-module-routine",
              status === "joker" && "border-2 border-module-routine",
              status === "missed" && "bg-fg/10",
              status === "off" && "bg-fg/4",
              status === "pending" && "border border-dashed border-module-routine/70",
            )}
          />
        </li>
      ))}
    </ol>
  );
}
