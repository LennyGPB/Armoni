import { cn } from "@/lib/utils";

const DELAYS = ["", "[animation-delay:150ms]", "[animation-delay:300ms]"];

/**
 * Squelette de résultats de recherche de livres (couverture + titre + auteur) pendant
 * que le catalogue répond. `label` est annoncé aux lecteurs d'écran.
 */
export function BookResultsSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-1">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className={cn(
            "flex animate-pulse items-center gap-4 p-2 motion-reduce:animate-none",
            DELAYS[index % DELAYS.length],
          )}
        >
          <span className="aspect-[2/3] w-11 shrink-0 rounded-xl bg-fg/8" />
          <span className="flex flex-1 flex-col gap-2">
            <span className={cn("h-3.5 rounded-full bg-fg/10", index % 2 ? "w-1/2" : "w-2/3")} />
            <span className="h-3 w-1/3 rounded-full bg-fg/6" />
          </span>
          <span className="size-10 shrink-0 rounded-full bg-fg/6" />
        </div>
      ))}
    </div>
  );
}
