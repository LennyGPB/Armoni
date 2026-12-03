import type { ComponentType, SVGProps } from "react";

import { BrainIcon, HomeIcon, ModulesIcon, ProgressIcon } from "@/components/ui/icons";

export type NavItem = {
  href: "/" | "/modules" | "/brain" | "/progress";
  labelKey: "home" | "modules" | "brain" | "progress";
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export const NAV_ITEMS = [
  { href: "/", labelKey: "home", icon: HomeIcon },
  { href: "/modules", labelKey: "modules", icon: ModulesIcon },
  { href: "/brain", labelKey: "brain", icon: BrainIcon },
  { href: "/progress", labelKey: "progress", icon: ProgressIcon },
] as const satisfies readonly NavItem[];

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
