import "server-only";

import type { ModuleServerDefinition } from "../types";
import { foodBriefSection } from "./brief";
import { FoodHomeCard } from "./components/home-card";
import { foodDumpTools } from "./dump/execute";

/** Partie serveur du module Alimentation (contrat : src/modules/README.md). */
export const foodServerModule: ModuleServerDefinition = {
  key: "FOOD",
  HomeCard: FoodHomeCard,
  dumpTools: foodDumpTools,
  briefSection: foodBriefSection,
};
