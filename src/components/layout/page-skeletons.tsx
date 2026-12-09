import { PageBackdrop } from "@/components/ui/page-backdrop";
import { cn } from "@/lib/utils";

/**
 * Squelettes de page (fichiers `loading.tsx`) : affichés dès le tap dans la barre du bas,
 * pendant que le serveur calcule la page. Sans texte (ni cookies, ni traduction) : ils font
 * partie de la coquille préchargée, donc la navigation est instantanée.
 */

const BAR = "animate-pulse rounded-full bg-fg/6 motion-reduce:animate-none";
const CARD = "rounded-4xl bg-surface/70 p-6 inset-shadow-glass";

function Bar({ className }: { className?: string }) {
  return <span className={cn("block", BAR, className)} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div aria-busy className="flex flex-col">
      <PageBackdrop />
      {children}
    </div>
  );
}

/** En-tête d'une ligne (titre à gauche, date ou compteur à droite). */
function HeaderLine() {
  return (
    <div className="mb-8 flex items-center justify-between gap-3">
      <Bar className="h-6 w-48" />
      <Bar className="h-4 w-16" />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <Shell>
      <HeaderLine />
      <div className="flex flex-col gap-12">
        {/* Le brief : l'entité et quelques lignes. */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3.5">
            <span className="size-14 animate-pulse rounded-blob bg-accent/15 motion-reduce:animate-none" />
            <Bar className="h-3 w-28" />
          </div>
          <div className="flex flex-col gap-3">
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-11/12" />
            <Bar className="h-4 w-3/5" />
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className={cn(CARD, "flex flex-col gap-4")}>
            <Bar className="h-5 w-32" />
            <Bar className="h-11 w-full rounded-3xl" />
            <Bar className="h-11 w-full rounded-3xl" />
          </div>
          <div className={cn(CARD, "flex items-center gap-4")}>
            <span className="size-16 shrink-0 animate-pulse rounded-full bg-fg/6 motion-reduce:animate-none" />
            <div className="flex flex-1 flex-col gap-2">
              <Bar className="h-5 w-2/5" />
              <Bar className="h-4 w-3/5" />
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}

export function ModulesSkeleton() {
  return (
    <Shell>
      <HeaderLine />
      <Bar className="mb-3 h-3 w-24" />
      <div className="flex flex-col gap-3">
        {[1, 2, 3, 4].map((key) => (
          <div key={key} className={cn(CARD, "flex h-44 flex-col justify-between p-5")}>
            <span className="size-8 animate-pulse rounded-blob bg-fg/6 motion-reduce:animate-none" />
            <Bar className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function BrainSkeleton() {
  return (
    <Shell>
      <div className="mb-10 flex flex-col items-center gap-5 pt-2">
        <span className="size-28 animate-pulse rounded-blob bg-accent/15 motion-reduce:animate-none" />
        <Bar className="h-8 w-64" />
        <Bar className="h-4 w-72" />
      </div>
      <span className="block h-14 border-b border-fg/10" />
      <div className="flex gap-2 overflow-hidden pt-4">
        <Bar className="h-9 w-44 shrink-0" />
        <Bar className="h-9 w-36 shrink-0" />
        <Bar className="h-9 w-52 shrink-0" />
      </div>
    </Shell>
  );
}

export function ProgressSkeleton() {
  return (
    <Shell>
      <div className="mb-8 flex flex-col items-center gap-4 pt-2">
        <span className="size-32 animate-pulse rounded-blob bg-accent/15 motion-reduce:animate-none" />
        <Bar className="h-7 w-48" />
        <Bar className="h-4 w-full max-w-sm" />
      </div>
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((key) => (
          <div key={key} className={cn(CARD, "flex flex-col gap-3")}>
            <Bar className="h-5 w-40" />
            <Bar className="h-4 w-4/5" />
            <Bar className="h-3 w-full" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

/** Toutes les autres pages : un titre et deux cartes. */
export function PageSkeleton() {
  return (
    <Shell>
      <div className="mb-8 flex items-center gap-3">
        <span className="size-11 animate-pulse rounded-blob bg-accent/20 motion-reduce:animate-none" />
        <Bar className="h-6 w-48" />
      </div>
      <div className="flex flex-col gap-4">
        <div className={cn(CARD, "flex flex-col gap-3")}>
          <Bar className="h-5 w-2/5" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-4/5" />
        </div>
        <div className={cn(CARD, "flex flex-col gap-3")}>
          <Bar className="h-5 w-1/3" />
          <Bar className="h-4 w-11/12" />
        </div>
      </div>
    </Shell>
  );
}
