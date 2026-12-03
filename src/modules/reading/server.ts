import "server-only";

import type { ModuleServerDefinition } from "../types";
import { readingBriefSection } from "./brief";
import { ReadingHomeCard } from "./components/home-card";
import { enrichReadingActions } from "./dump/enrich";
import { readingDumpTools } from "./dump/execute";
import { importFavoriteBooks, readingOnboardingHighlight } from "./onboarding";

/** Partie serveur du module Lecture (contrat : src/modules/README.md). */
export const readingServerModule: ModuleServerDefinition = {
  key: "READING",
  HomeCard: ReadingHomeCard,
  dumpTools: readingDumpTools,
  enrichDump: enrichReadingActions,
  briefSection: readingBriefSection,
  onOnboardingGenerate: readingOnboardingHighlight,
  onOnboardingComplete: importFavoriteBooks,
};
