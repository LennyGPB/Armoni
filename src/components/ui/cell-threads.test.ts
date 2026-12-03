import { describe, expect, it } from "vitest";

import { neighbourLinks, type CellBox } from "./cell-threads";

const cell = (x: number, y: number): CellBox => ({ x, y, w: 100, h: 80 });

describe("neighbourLinks", () => {
  it("relie une colonne en chaîne", () => {
    const cells = [0, 1, 2, 3].map((i) => cell(0, i * 110));
    expect(neighbourLinks(cells)).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
    ]);
  });

  it("relie une grille de 2 colonnes à droite et en dessous (tout est connecté)", () => {
    const cells = [0, 1, 2, 3, 4, 5].map((i) => cell((i % 2) * 130, Math.floor(i / 2) * 110));
    expect(neighbourLinks(cells)).toEqual([
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [3, 5],
      [4, 5],
    ]);
  });

  it("relie un carrousel horizontal de proche en proche", () => {
    const cells = [0, 1, 2].map((i) => cell(i * 140, 0));
    expect(neighbourLinks(cells)).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });
});
