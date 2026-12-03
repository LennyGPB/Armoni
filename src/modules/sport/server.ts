import "server-only";

import type { ModuleServerDefinition } from "../types";
import { sportBriefSection } from "./brief";
import { SportHomeCard } from "./components/home-card";
import { enrichSportActions } from "./dump/enrich";
import { sportDumpTools } from "./dump/execute";

/** Partie serveur du module Sport (contrat : src/modules/README.md). */
export const sportServerModule: ModuleServerDefinition = {
  key: "SPORT",
  HomeCard: SportHomeCard,
  dumpTools: sportDumpTools,
  enrichDump: enrichSportActions,
  briefSection: sportBriefSection,
};
