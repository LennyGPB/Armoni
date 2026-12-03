import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import { lookupMessage } from "@/i18n/lookup";
import {
  ASPIRATIONS,
  CHRONOTYPES,
  DAILY_TIMES,
  IDENTITIES,
  INTERESTS,
  TONES,
} from "@/lib/profile/options";

import { defaultCurrency, moduleAnswersSchema, MODULE_LIST, readBooks } from "./registry";

/** Toutes les clés construites dynamiquement depuis le registre et les options du profil. */
function dynamicKeys(): string[] {
  const keys: string[] = [];
  for (const def of MODULE_LIST) {
    keys.push(`registry.${def.key}.name`, `registry.${def.key}.description`);
    for (const question of def.onboardingQuestions) {
      const base = `registry.${def.key}.questions.${question.id}`;
      keys.push(`${base}.label`, `${base}.short`);
      if (question.kind === "single" || question.kind === "multi") {
        for (const option of question.options) keys.push(`${base}.options.${option}`);
      }
    }
  }
  for (const v of IDENTITIES) keys.push(`profile.options.identity.${v}`);
  for (const v of ASPIRATIONS) keys.push(`profile.options.aspirations.${v}`);
  for (const v of INTERESTS) keys.push(`profile.options.interests.${v}`);
  for (const v of CHRONOTYPES) keys.push(`profile.options.chronotype.${v}`);
  for (const v of DAILY_TIMES) keys.push(`profile.options.dailyTime.${v}`);
  for (const v of TONES) {
    for (const part of ["name", "description", "example"])
      keys.push(`profile.options.tone.${v}.${part}`);
  }
  return keys;
}

describe("registre des modules", () => {
  it.each([
    ["fr", fr],
    ["en", en],
  ])("a tous ses libellés en %s", (_, messages) => {
    const missing = dynamicKeys().filter((key) => !lookupMessage(messages, key));
    expect(missing).toEqual([]);
  });

  it("chaque module a au plus 5 questions, Routines aucune", () => {
    for (const def of MODULE_LIST) {
      expect(def.onboardingQuestions.length).toBeLessThanOrEqual(5);
    }
    expect(MODULE_LIST.find((m) => m.key === "ROUTINES")?.onboardingQuestions).toEqual([]);
  });

  it("valide les réponses et refuse les options inconnues", () => {
    const food = moduleAnswersSchema("FOOD");
    expect(food.safeParse({ diet: "vegan", goal: "healthy" }).success).toBe(true);
    // « autre » autorisé sur le régime : texte libre accepté.
    expect(food.safeParse({ diet: "sans gluten" }).success).toBe(true);
    expect(food.safeParse({ goal: "casino" }).success).toBe(false);
    const sport = moduleAnswersSchema("SPORT");
    expect(sport.safeParse({ sessionsPerWeek: 3 }).success).toBe(true);
    expect(sport.safeParse({ sessionsPerWeek: 40 }).success).toBe(false);
    const budget = moduleAnswersSchema("BUDGET");
    expect(
      budget.safeParse({ savingsGoal: { name: "Japon", amount: 3000, deadline: "2027-06" } })
        .success,
    ).toBe(true);
    expect(
      budget.safeParse({ savingsGoal: { name: "x", amount: -5, deadline: null } }).success,
    ).toBe(false);
  });

  it("lit les livres à tous les formats (titre seul, ancien coverId, nouvelle couverture)", () => {
    const cover = "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1";
    expect(
      readBooks([
        "Dune",
        { title: "Sapiens", author: "Yuval Noah Harari", coverId: 12345 },
        { title: "Rappelle-toi", author: "Harlan Coben", cover },
        42,
      ]),
    ).toEqual([
      { title: "Dune", author: null, cover: null },
      {
        title: "Sapiens",
        author: "Yuval Noah Harari",
        cover: "https://covers.openlibrary.org/b/id/12345-M.jpg",
      },
      { title: "Rappelle-toi", author: "Harlan Coben", cover },
    ]);
  });

  it("ignore une couverture hébergée ailleurs, sans perdre le livre", () => {
    const reading = moduleAnswersSchema("READING");
    expect(
      reading.parse({
        favoriteBooks: [{ title: "Dune", author: null, cover: "https://evil.example/x.jpg" }],
      }),
    ).toEqual({ favoriteBooks: [{ title: "Dune", author: null, cover: null }] });
  });

  it("accepte plusieurs objectifs et convertit une ancienne réponse unique", () => {
    const food = moduleAnswersSchema("FOOD");
    expect(food.parse({ goal: ["healthy", "cheapFast"] })).toEqual({
      goal: ["healthy", "cheapFast"],
    });
    expect(food.parse({ goal: "healthy" })).toEqual({ goal: ["healthy"] });
    expect(food.safeParse({ goal: ["healthy", "casino"] }).success).toBe(false);
    expect(moduleAnswersSchema("SPORT").parse({ goal: "muscle" })).toEqual({ goal: ["muscle"] });
  });

  it("déduit la devise par défaut", () => {
    expect(defaultCurrency("fr", "Europe/Paris")).toBe("EUR");
    expect(defaultCurrency("en", "America/New_York")).toBe("USD");
    expect(defaultCurrency("en", "Europe/London")).toBe("GBP");
  });
});
