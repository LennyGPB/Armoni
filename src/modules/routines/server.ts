import "server-only";

import type { ModuleServerDefinition } from "../types";
import { routinesBriefSection } from "./brief";
import { RoutinesHomeCard } from "./components/home-card";
import { enrichRoutinesActions } from "./dump/enrich";
import { routinesDumpTools } from "./dump/execute";

/** Partie serveur du module Routines (contrat : src/modules/README.md). */
export const routinesServerModule: ModuleServerDefinition = {
  key: "ROUTINES",
  HomeCard: RoutinesHomeCard,
  dumpTools: routinesDumpTools,
  enrichDump: enrichRoutinesActions,
  briefSection: routinesBriefSection,
};
