import { FluidEntity } from "@/components/ui/fluid-entity";
import { cn } from "@/lib/utils";
import { MODULES } from "@/modules/registry";

const ICONS = Object.values(MODULES).map((module) => module.icon);
/** Durée d'une icône ; le cycle complet (globals.css) dure 12 s pour 6 icônes. */
const STEP_S = 12 / ICONS.length;

/**
 * L'entité de l'onboarding : fixée en haut de l'écran, derrière le contenu.
 * Elle ondule et flotte sur place (grande sur l'accueil, discrète ensuite).
 * Sur l'accueil, les icônes des modules émergent de la matière l'une après l'autre.
 */
export function OnboardingEntity({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-[9vh] z-0 flex justify-center"
    >
      <FluidEntity
        size={compact ? "md" : "xl"}
        lively
        listening={!compact}
        className={cn(
          "transition-[width,height,opacity] duration-700 ease-out",
          compact ? "opacity-35" : "opacity-100",
        )}
      >
        {compact ? null : (
          <div className="grid">
            {ICONS.map((Icon, i) => (
              <span
                key={i}
                style={{ animationDelay: `${i * STEP_S}s` }}
                className="col-start-1 row-start-1 grid animate-icon-cycle"
              >
                {/* Relief : ombre portée décalée sous l'icône claire. */}
                <Icon className="col-start-1 row-start-1 size-16 translate-x-0.5 translate-y-1 text-black/25" />
                <Icon className="col-start-1 row-start-1 size-16 text-white/90" />
              </span>
            ))}
          </div>
        )}
      </FluidEntity>
    </div>
  );
}
