import { Children, Fragment, type ComponentType, type ReactNode, type SVGProps } from "react";

import { OutlineNeck } from "@/components/daily/liquid-neck";
import { ModuleIcon3D, type BubbleTone } from "@/components/home/module-icon-3d";
import { cn } from "@/lib/utils";

/** Couleurs d'un bloc : celles d'un module, ou l'accent (`entity`). Chaînes complètes. */
export const BLOCK_TONES: Record<BubbleTone, { border: string; text: string; drop: string }> = {
  entity: { border: "border-fg/12", text: "text-accent", drop: "bg-accent" },
  read: { border: "border-fg/12", text: "text-module-read", drop: "bg-module-read" },
  food: { border: "border-fg/12", text: "text-module-food", drop: "bg-module-food" },
  trip: { border: "border-fg/12", text: "text-module-trip", drop: "bg-module-trip" },
  sport: { border: "border-fg/12", text: "text-module-sport", drop: "bg-module-sport" },
  routine: {
    border: "border-fg/12",
    text: "text-module-routine",
    drop: "bg-module-routine",
  },
  budget: {
    border: "border-fg/12",
    text: "text-module-budget",
    drop: "bg-module-budget",
  },
};

/**
 * Bloc de la D.A. FLUID (accueil, progression) : pas de fond, une bordure à sa couleur, son nom
 * précédé de sa bulle 3D (matière de l'entité, pictogramme en relief).
 * `aside` : une info courte à droite (ex. un compteur).
 */
export function ToneBlock({
  tone,
  icon,
  title,
  titleId,
  aside,
  level = 2,
  children,
  className,
}: {
  tone: BubbleTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  titleId?: string;
  aside?: ReactNode;
  /** Niveau du titre (3 quand le bloc est sous un autre titre). */
  level?: 2 | 3;
  children: ReactNode;
  className?: string;
}) {
  const colors = BLOCK_TONES[tone];
  const Heading = level === 3 ? "h3" : "h2";
  return (
    <section
      aria-labelledby={titleId}
      className={cn("relative rounded-4xl border px-5 pt-4 pb-2", colors.border, className)}
    >
      <div className="flex items-center justify-between gap-3">
        <Heading
          id={titleId}
          className={cn("flex min-w-0 items-center gap-2.5 text-sm font-semibold", colors.text)}
        >
          <ModuleIcon3D tone={tone} icon={icon} className="-my-1 size-9 shrink-0" />
          {title}
        </Heading>
        {aside ? <div className="flex shrink-0 items-center gap-3">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Intercale un col au trait entre les blocs présents (les absents valent `null`). */
export function LinkedBlocks({ children }: { children: ReactNode }) {
  return Children.toArray(children).map((block, index) => (
    <Fragment key={index}>
      {index > 0 ? <OutlineNeck className="mx-auto" /> : null}
      {block}
    </Fragment>
  ));
}
