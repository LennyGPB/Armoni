"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { isActivePath, NAV_ITEMS } from "./nav-items";

/** Navigation desktop (≥ md). Sur mobile, c'est la BottomNav. */
export function TopNav({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className={className}>
      <ul className="flex items-center gap-1 rounded-bubble-sm border border-border bg-surface p-1">
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-bubble-sm px-4 text-sm font-medium text-muted",
                  "transition-colors hover:text-fg motion-reduce:transition-none",
                  "aria-[current=page]:bg-bg aria-[current=page]:text-fg",
                  "outline-none focus-visible:outline-2 focus-visible:outline-accent",
                )}
              >
                <Icon className="size-4.5" />
                {t(item.labelKey)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
