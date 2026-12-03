import type { ComponentType, ReactNode, RefObject, SVGProps } from "react";

import { cn } from "@/lib/utils";
import type { ModuleTone } from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

/**
 * En-tête d'un module (étapes d'onboarding, pages de module) : icône dans un blob vivant aux
 * couleurs du module, petite mention « MODULE », nom en grand, puis un contenu libre en dessous.
 */
export function ModuleHero({
  icon: Icon,
  tone,
  label,
  title,
  headingRef,
  headingId,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone: ModuleTone;
  label: string;
  title: string;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  headingId?: string;
  children?: ReactNode;
}) {
  const colors = MODULE_TONE_CLASSES[tone];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <span className={cn("relative grid size-16 shrink-0 place-items-center", colors.text)}>
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 animate-blob rounded-blob motion-reduce:animate-none",
              colors.soft,
            )}
          />
          <Icon className="relative size-7" />
        </span>
        <div className="flex min-w-0 flex-col">
          <p className={cn("text-xs font-semibold tracking-[0.2em] uppercase", colors.text)}>
            {label}
          </p>
          <h1
            id={headingId}
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
            className="font-display text-[2.5rem] leading-[1.05] font-semibold tracking-tight outline-none"
          >
            {title}
          </h1>
        </div>
      </div>
      {children}
    </div>
  );
}
