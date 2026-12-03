import { describe, expect, it } from "vitest";

import { computeCostUsd } from "./pricing";

describe("computeCostUsd", () => {
  it("calcule le coût avec cache (Sonnet 5.5)", () => {
    // 1 000 000 de tokens de chaque type → 2 + 0,1 + 2,5 + 10
    const cost = computeCostUsd("claude-sonnet-5-5", {
      inputNoCache: 1_000_000,
      cacheRead: 1_000_000,
      cacheWrite: 1_000_000,
      output: 1_000_000,
    });
    expect(cost).toBeCloseTo(14.6, 6);
  });

  it("renvoie null pour un modèle inconnu", () => {
    expect(
      computeCostUsd("gpt-x", { inputNoCache: 1, cacheRead: 0, cacheWrite: 0, output: 1 }),
    ).toBeNull();
  });
});
