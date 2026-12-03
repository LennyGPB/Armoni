"use client";

import { useState, useSyncExternalStore, type AnimationEvent } from "react";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { cn } from "@/lib/utils";

/** Banque de trajets (globals.css) : tous partent et reviennent au même point, ils s'enchaînent sans coupure. */
const ROAMS = ["animate-roam-a", "animate-roam-b", "animate-roam-c", "animate-roam-d"] as const;

/** Tirage au chargement de la page (côté client uniquement). */
const FIRST_PICK = Math.floor(Math.random() * ROAMS.length);

function pickOther(current: number): number {
  const next = Math.floor(Math.random() * (ROAMS.length - 1));
  return next >= current ? next + 1 : next;
}

const noopSubscribe = () => () => {};

/**
 * L'entité qui se balade sur tout l'écran, derrière le contenu (grande sur l'accueil,
 * plus petite sur les autres étapes, sans interrompre son trajet) :
 * elle longe les bords, plonge derrière le bouton, grossit, revient.
 * Un trajet tiré au hasard à l'arrivée, puis un autre à chaque fin de boucle.
 * Animations réduites : elle reste immobile en haut de l'écran.
 */
export function RoamingEntity({ compact = false }: { compact?: boolean }) {
  // Rien au rendu serveur (pas de tirage au hasard côté serveur → pas d'écart d'hydratation).
  const first = useSyncExternalStore(
    noopSubscribe,
    () => FIRST_PICK,
    () => null,
  );
  const [picked, setPicked] = useState<number | null>(null);
  const current = picked ?? first;

  function onIteration(event: AnimationEvent<HTMLDivElement>) {
    // Ignore les animations des enfants (ondulation, flottement, ondes).
    if (event.target !== event.currentTarget || current === null) return;
    setPicked(pickOther(current));
  }

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Trajet (transform animé) → centrage → entité (qui flotte et ondule elle-même). */}
      <div
        onAnimationIteration={onIteration}
        className={cn(
          "absolute top-[9vh] left-1/2 will-change-transform motion-reduce:animate-none",
          current !== null && ROAMS[current],
        )}
      >
        {/* Sur les étapes de questions, semi-transparente : le texte reste lisible quand elle passe derrière. */}
        <div
          className={cn(
            "-translate-x-1/2 transition-opacity duration-700",
            compact ? "opacity-35" : "opacity-100",
          )}
        >
          <FluidEntity
            size={compact ? "md" : "xl"}
            lively
            listening={!compact}
            className="transition-[width,height] duration-700 ease-out"
          />
        </div>
      </div>
    </div>
  );
}
