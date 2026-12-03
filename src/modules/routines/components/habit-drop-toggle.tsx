import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * Goutte à cocher (Routines) : un rond qui réagit au survol, la goutte se remplit de liquide
 * au tap et une coche apparaît. À placer dans un bouton `group`.
 */
export function HabitDropToggle({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full border text-module-routine transition-[background-color,border-color,scale] duration-200 group-active:scale-90 motion-reduce:transition-none",
        done
          ? "border-transparent bg-module-routine/15"
          : "border-border bg-fg/4 group-hover:border-module-routine/40 group-hover:bg-module-routine/8",
      )}
    >
      <span className="relative grid size-5 rotate-45 place-items-center rounded-drop border-2 border-current">
        <span
          className={cn(
            "absolute inset-0 origin-center rounded-[inherit] bg-current transition-transform duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none",
            done ? "scale-100" : "scale-0 group-hover:scale-50",
          )}
        />
        <CheckIcon
          className={cn(
            "relative size-3 -rotate-45 text-bg transition-opacity duration-200 motion-reduce:transition-none",
            done ? "opacity-100" : "opacity-0",
          )}
        />
      </span>
    </span>
  );
}
