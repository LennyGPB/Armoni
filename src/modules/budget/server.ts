import "server-only";

import type { ModuleServerDefinition } from "../types";
import { budgetBriefSection } from "./brief";
import { BudgetHomeCard } from "./components/home-card";
import { enrichBudgetActions } from "./dump/enrich";
import { budgetDumpTools } from "./dump/execute";

/** Partie serveur du module Budget (contrat : src/modules/README.md). */
export const budgetServerModule: ModuleServerDefinition = {
  key: "BUDGET",
  HomeCard: BudgetHomeCard,
  dumpTools: budgetDumpTools,
  enrichDump: enrichBudgetActions,
  briefSection: budgetBriefSection,
};
