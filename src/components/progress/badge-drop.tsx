import type { ComponentType, CSSProperties, SVGProps } from "react";

import {
  BoltIcon,
  BookIcon,
  DumbbellIcon,
  FoodIcon,
  LeafIcon,
  ListIcon,
  PlaneIcon,
  RepeatIcon,
  SmileIcon,
  SparkIcon,
  StarIcon,
  WalletIcon,
} from "@/components/ui/icons";
import type { BadgeIcon, BadgeTone } from "@/lib/progress/badges";
import { cn } from "@/lib/utils";

const ICONS: Record<BadgeIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  book: BookIcon,
  dumbbell: DumbbellIcon,
  leaf: LeafIcon,
  repeat: RepeatIcon,
  food: FoodIcon,
  wallet: WalletIcon,
  plane: PlaneIcon,
  bolt: BoltIcon,
  star: StarIcon,
  smile: SmileIcon,
  spark: SparkIcon,
  list: ListIcon,
};

/** Une seule couleur pour tous les badges (l'accent) : la page reste sobre. */
const TONES: Record<BadgeTone, string> = {
  accent: "text-accent",
  read: "text-accent",
  food: "text-accent",
  trip: "text-accent",
  sport: "text-accent",
  routine: "text-accent",
  budget: "text-accent",
};

/**
 * Badge en goutte : obtenu, la goutte est pleine de l'accent ; à débloquer,
 * elle est grisée et se remplit en partie selon la progression (`--fill`).
 */
export function BadgeDrop({
  icon,
  tone,
  earned,
  ratio,
  size = "md",
}: {
  icon: BadgeIcon;
  tone: BadgeTone;
  earned: boolean;
  /** 0 à 1, pour un badge pas encore obtenu. */
  ratio: number;
  size?: "md" | "lg";
}) {
  const Icon = ICONS[icon];
  const fill = `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`;
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center",
        size === "lg" ? "size-24" : "size-14",
        earned ? TONES[tone] : "text-muted",
      )}
    >
      <span
        style={{ "--fill": earned ? "100%" : fill } as CSSProperties}
        className={cn(
          "absolute inset-[12%] rotate-45 overflow-hidden rounded-drop border-2",
          earned ? "border-transparent bg-current/15" : "border-fg/10 bg-fg/4",
        )}
      >
        {/* Liquide qui monte du bas (droit, malgré la rotation de la goutte). */}
        <span className="absolute inset-0 -rotate-45">
          <span
            className={cn(
              "absolute inset-x-[-30%] bottom-[-30%] h-[calc(var(--fill)*1.6)] transition-[height] duration-700",
              earned ? "bg-current/25" : "bg-fg/10",
            )}
          />
        </span>
      </span>
      <Icon className={cn("relative", size === "lg" ? "size-9" : "size-6")} />
    </span>
  );
}
