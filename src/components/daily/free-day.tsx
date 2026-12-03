import { cn } from "@/lib/utils";

/**
 * « Journée libre » : pastille affichée quand aucune tâche n'est prévue (à la place d'une phrase).
 * Une goutte vide en contour, qui ondule doucement.
 */
export function FreeDayPill({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-9 items-center gap-2.5 rounded-full border border-accent/25 bg-accent/10 pr-4 pl-3 text-sm font-semibold text-accent",
        className,
      )}
    >
      <span
        aria-hidden
        className="size-3.5 rotate-45 animate-blob rounded-drop border-2 border-current motion-reduce:animate-none"
      />
      {label}
    </span>
  );
}
