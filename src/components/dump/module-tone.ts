import type { ChipTone } from "@/components/ui/chip";
import { MODULES, type ModuleKey } from "@/modules/registry";

/** Couleur d'un module (registre). Sans module : neutre (« Général »). */
export function moduleTone(module: ModuleKey | null): ChipTone {
  return module ? MODULES[module].tone : "neutral";
}
