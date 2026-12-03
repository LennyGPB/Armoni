import { describe, expect, it } from "vitest";

import { limitHighlights, parseHighlights, stripHighlights } from "./highlight";

describe("mots importants du portrait", () => {
  it("découpe le texte en segments surlignés ou non", () => {
    expect(parseHighlights("Tu veux devenir **plus organisé** et **serein**.")).toEqual([
      { text: "Tu veux devenir ", highlight: false },
      { text: "plus organisé", highlight: true },
      { text: " et ", highlight: false },
      { text: "serein", highlight: true },
      { text: ".", highlight: false },
    ]);
  });

  it("retire les marqueurs mal fermés au lieu de les afficher", () => {
    expect(stripHighlights("Tu es **freelance et entrepreneur.")).toBe(
      "Tu es freelance et entrepreneur.",
    );
  });

  it("retire les marqueurs pour le contexte texte", () => {
    expect(stripHighlights("Tu lis **un livre par mois**.")).toBe("Tu lis un livre par mois.");
  });

  it("limite le nombre de mises en avant", () => {
    expect(limitHighlights("**a** **b** **c**", 2)).toBe("**a** **b** c");
  });
});
