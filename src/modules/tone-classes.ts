import type { ModuleTone } from "./registry";

/** Classes Tailwind par couleur de module (chaînes complètes : détectables par Tailwind). */
export const MODULE_TONE_CLASSES: Record<
  ModuleTone,
  { text: string; soft: string; solid: string; faded: string; border: string }
> = {
  read: {
    text: "text-module-read",
    soft: "bg-module-read/15",
    solid: "bg-module-read",
    faded: "bg-module-read/45",
    border: "border-module-read/30",
  },
  food: {
    text: "text-module-food",
    soft: "bg-module-food/15",
    solid: "bg-module-food",
    faded: "bg-module-food/45",
    border: "border-module-food/30",
  },
  trip: {
    text: "text-module-trip",
    soft: "bg-module-trip/15",
    solid: "bg-module-trip",
    faded: "bg-module-trip/45",
    border: "border-module-trip/30",
  },
  sport: {
    text: "text-module-sport",
    soft: "bg-module-sport/15",
    solid: "bg-module-sport",
    faded: "bg-module-sport/45",
    border: "border-module-sport/30",
  },
  routine: {
    text: "text-module-routine",
    soft: "bg-module-routine/15",
    solid: "bg-module-routine",
    faded: "bg-module-routine/45",
    border: "border-module-routine/30",
  },
  budget: {
    text: "text-module-budget",
    soft: "bg-module-budget/15",
    solid: "bg-module-budget",
    faded: "bg-module-budget/45",
    border: "border-module-budget/30",
  },
};
