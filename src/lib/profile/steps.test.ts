import { describe, expect, it } from "vitest";

import { MODULE_LIST } from "@/modules/registry";

import { buildSteps, isOnboardingStep, moduleOfStep } from "./steps";

describe("écrans des modules", () => {
  it("chaque question apparaît dans exactement un écran, 1 à 2 questions par écran", () => {
    for (const def of MODULE_LIST) {
      const ids = def.screens.flat();
      expect(ids.sort()).toEqual(def.onboardingQuestions.map((q) => q.id).sort());
      for (const screen of def.screens) {
        expect(screen.length).toBeGreaterThanOrEqual(1);
        expect(screen.length).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe("étapes de l'onboarding", () => {
  it("ajoute les écrans des modules actifs, dans l'ordre du registre", () => {
    const steps = buildSteps(["BUDGET", "FOOD", "ROUTINES"]);
    expect(steps.slice(8, -2)).toEqual([
      "module:FOOD:0",
      "module:FOOD:1",
      "module:FOOD:2",
      "module:BUDGET:0",
      "module:BUDGET:1",
    ]);
    expect(steps.at(-2)).toBe("generate");
    expect(steps.at(-1)).toBe("reveal");
  });

  it("valide et décode les clés d'étape", () => {
    expect(isOnboardingStep("module:FOOD:2")).toBe(true);
    expect(isOnboardingStep("module:FOOD")).toBe(false);
    expect(isOnboardingStep("module:CASINO:0")).toBe(false);
    expect(isOnboardingStep("rhythm")).toBe(true);
    expect(isOnboardingStep("identityDetail")).toBe(true);
    expect(moduleOfStep("module:SPORT:1")).toEqual({ key: "SPORT", screen: 1 });
    expect(moduleOfStep("tone")).toBeNull();
  });
});
