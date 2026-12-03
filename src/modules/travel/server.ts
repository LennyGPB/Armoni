import "server-only";

import type { ModuleServerDefinition } from "../types";
import { travelBriefSection } from "./brief";
import { TravelHomeCard } from "./components/home-card";
import { enrichTravelActions } from "./dump/enrich";
import { travelDumpTools } from "./dump/execute";

/** Partie serveur du module Voyage (contrat : src/modules/README.md). */
export const travelServerModule: ModuleServerDefinition = {
  key: "TRAVEL",
  HomeCard: TravelHomeCard,
  dumpTools: travelDumpTools,
  enrichDump: enrichTravelActions,
  briefSection: travelBriefSection,
};
