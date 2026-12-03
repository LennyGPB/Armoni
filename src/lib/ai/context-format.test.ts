import { describe, expect, it } from "vitest";

import { EVAL_PROFILE } from "./dump/__fixtures__/cases";
import { allowedTools } from "./dump/schemas";
import { formatUserContext } from "./context-format";

describe("formatUserContext", () => {
  it("décrit le profil en anglais, avec les modules actifs et inactifs", () => {
    const { profileText, enabledModules } = formatUserContext({
      ...EVAL_PROFILE,
      modules: EVAL_PROFILE.modules.map((m) => ({ ...m, enabled: m.key !== "SPORT" })),
    });
    expect(enabledModules).not.toContain("SPORT");
    expect(profileText).toContain("Who they are: Developer");
    expect(profileText).toContain("Wants to become: More disciplined; Fit");
    expect(profileText).toContain("Night owl");
    expect(profileText).toContain("Reading (format: E-reader; pace: A book a month)");
    expect(profileText).toContain("habits they keep: Méditer 10 min");
    expect(profileText).toContain("Inactive modules: Sport");
  });

  it("décrit les livres aimés avec leur auteur", () => {
    const { profileText } = formatUserContext({
      ...EVAL_PROFILE,
      modules: [
        {
          key: "READING",
          enabled: true,
          settings: {
            favoriteBooks: ["Dune", { title: "Sapiens", author: "Yuval Noah Harari", coverId: 1 }],
          },
        },
      ],
    });
    expect(profileText).toContain("favorite books: Dune; Sapiens by Yuval Noah Harari");
  });

  it("garde le texte libre tel quel", () => {
    const { profileText } = formatUserContext({ ...EVAL_PROFILE, aspirations: ["plus patient"] });
    expect(profileText).toContain("Wants to become: plus patient");
  });
});

describe("allowedTools", () => {
  it("garde les outils de base et ceux des modules actifs", () => {
    const tools = allowedTools(["READING"]);
    expect([...tools].sort()).toEqual(
      [
        "addBookToList",
        "createNote",
        "createTask",
        "logReading",
        "saveBookNote",
        "suggestProfileUpdate",
      ].sort(),
    );
  });
});
