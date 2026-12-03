import "server-only";

import type { ModuleAction } from "@/lib/ai/dump/schemas";

import type { ModuleKey } from "./keys";
import { readingServerModule } from "./reading/server";
import { routinesServerModule } from "./routines/server";
import { sportServerModule } from "./sport/server";
import { budgetServerModule } from "./budget/server";
import { foodServerModule } from "./food/server";
import { travelServerModule } from "./travel/server";
import type { ModuleDumpTool, ModuleServerDefinition } from "./types";

/**
 * Registre SERVEUR des modules : cartes d'accueil, exécution des outils du dump, brief, onboarding.
 * Un module pas encore développé n'a pas d'entrée (carte « Bientôt » sur l'accueil).
 */
export const MODULE_SERVER: Partial<Record<ModuleKey, ModuleServerDefinition>> = {
  READING: readingServerModule,
  ROUTINES: routinesServerModule,
  SPORT: sportServerModule,
  BUDGET: budgetServerModule,
  FOOD: foodServerModule,
  TRAVEL: travelServerModule,
};

/** Exécution d'un outil de module, trouvée dans le registre. */
export function moduleToolFor<A extends ModuleAction>(action: A): ModuleDumpTool<A> | null {
  for (const definition of Object.values(MODULE_SERVER)) {
    const tool = definition?.dumpTools?.[action.tool];
    if (tool) return tool as unknown as ModuleDumpTool<A>;
  }
  return null;
}
