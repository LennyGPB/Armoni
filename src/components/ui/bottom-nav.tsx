"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { useCapture } from "@/components/dump/capture-provider";
import { isActivePath, NAV_ITEMS, type NavItem } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";
import { MODULE_LIST } from "@/modules/registry";

type BottomNavProps = {
  /** `false` : rendu dans le flux (utile pour /dev/ui). */
  floating?: boolean;
  /** Par défaut : ouvre la zone de dump (CaptureProvider). */
  onCapture?: () => void;
  className?: string;
};

/** Hauteurs de repos + décalages : l'icône reste une onde lisible même sans animation. */
const EQ_BARS = [
  "h-2.5 [animation-delay:-0.9s]",
  "h-4 [animation-delay:-0.3s]",
  "h-5 [animation-delay:-0.6s]",
  "h-3.5 [animation-delay:-0.15s]",
  "h-2 [animation-delay:-0.75s]",
];

/** Colonne de la grille (5 colonnes, la 3e est le bouton central) pour chaque onglet. */
const SLOTS = [0, 1, 3, 4] as const;

/** Les pages d'un module (/budget, /food…) appartiennent à l'onglet Modules. */
function activeIndex(pathname: string): number {
  const direct = NAV_ITEMS.findIndex((item) => isActivePath(pathname, item.href));
  if (direct !== -1) return direct;
  const inModule = MODULE_LIST.some(
    (module) => module.routes && isActivePath(pathname, module.routes.main),
  );
  return inModule ? 1 : -1;
}

/** Surface en verre dépoli : translucide, floutée, liseré clair. Aucun halo extérieur. */
const GLASS =
  "border border-fg/10 bg-surface/60 inset-shadow-glass backdrop-blur-xl backdrop-saturate-150";

export function BottomNav({ floating = true, onCapture, className }: BottomNavProps) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const capture = useCapture();
  const [first, second, third, fourth] = NAV_ITEMS;
  const active = activeIndex(pathname);
  const slot = active === -1 ? 2 : SLOTS[active];

  return (
    <nav
      aria-label={t("label")}
      className={cn(
        floating
          ? "fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
          : "relative pt-6",
        className,
      )}
    >
      <div className="relative mx-auto max-w-md">
        <div
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 rounded-full", GLASS)}
        />

        <ActiveBlob slot={slot} visible={active !== -1} />

        <ul className="relative grid h-16 grid-cols-5 items-center px-1">
          <NavLink item={first} label={t(first.labelKey)} active={active === 0} />
          <NavLink item={second} label={t(second.labelKey)} active={active === 1} />
          <li className="flex justify-center">
            <CaptureButton
              label={t("capture")}
              expanded={capture?.isOpen}
              onClick={onCapture ?? (capture ? () => capture.openCapture() : undefined)}
            />
          </li>
          <NavLink item={third} label={t(third.labelKey)} active={active === 2} />
          <NavLink item={fourth} label={t(fourth.labelKey)} active={active === 3} />
        </ul>
      </div>
    </nav>
  );
}

/**
 * Gros blob vert derrière l'onglet actif. Il glisse vers l'onglet de la page courante
 * (transition sur `left`, piloté par `--slot`) et s'étire pendant le trajet : le calque
 * intérieur est remonté à chaque changement pour rejouer `blob-hop`.
 */
function ActiveBlob({ slot, visible }: { slot: number; visible: boolean }) {
  return (
    <span
      aria-hidden
      style={{ "--slot": slot } as CSSProperties}
      className={cn(
        "pointer-events-none absolute top-1/2 left-[calc(var(--slot)*20%+10%)] size-15 -translate-1/2",
        "transition-[left,opacity] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)]",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <span key={slot} className="absolute inset-0 animate-blob-hop">
        <span className="absolute inset-0 animate-blob rounded-blob border border-accent/25 bg-accent/15 inset-shadow-glass" />
      </span>
    </span>
  );
}

/**
 * Bouton central : le même blob de verre vert que l'onglet actif, qui ondule.
 * Seul le calque décoratif bouge : la zone cliquable reste fixe.
 */
function CaptureButton({
  label,
  expanded,
  onClick,
}: {
  label: string;
  expanded?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      onClick={onClick}
      className={cn(
        "group relative grid size-16 -translate-y-4 place-items-center rounded-full text-accent",
        "transition-[scale] duration-200 active:scale-95 motion-reduce:transition-none",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
      )}
    >
      {/* Même blob que l'onglet actif : verre vert translucide */}
      <span
        aria-hidden
        className="absolute inset-0 animate-blob rounded-blob border border-accent/25 bg-accent/15 inset-shadow-glass backdrop-blur-xl"
      />

      <span aria-hidden className="relative flex h-5 items-center gap-0.75">
        {EQ_BARS.map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-0.75 animate-eq rounded-full bg-current motion-reduce:animate-none",
              bar,
            )}
          />
        ))}
      </span>
    </button>
  );
}

function NavLink({ item, label, active }: { item: NavItem; label: string; active: boolean }) {
  const Icon = item.icon;
  return (
    <li className="flex min-w-0 justify-center">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex w-full min-w-0 flex-col items-center gap-1 rounded-full px-0.5 py-1.5 text-[0.625rem] font-medium text-muted",
          "transition-colors hover:text-fg aria-[current=page]:text-fg motion-reduce:transition-none",
          "outline-none focus-visible:outline-2 focus-visible:outline-accent",
        )}
      >
        <Icon className="size-6 shrink-0 group-aria-[current=page]:text-accent" />
        <span className="max-w-full truncate leading-tight whitespace-nowrap">{label}</span>
      </Link>
    </li>
  );
}
