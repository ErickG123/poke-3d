import { describe, it, expect } from "vitest";
import {
  creatures,
  moves,
  moveById,
  MoveSchema,
  arenas,
  multiplier,
} from "../packages/catalog/src/index";
describe("catálogo", () => {
  it("contém conteúdo íntegro e referências resolvidas", () => {
    expect(creatures).toHaveLength(12);
    expect(moves).toHaveLength(32);
    expect(arenas).toHaveLength(5);
    expect(new Set(moves.map((m) => m.id)).size).toBe(moves.length);
    moves.forEach((m) => expect(MoveSchema.safeParse(m).success).toBe(true));
    creatures.forEach((c) => {
      expect(c.moves).toHaveLength(4);
      c.moves.forEach((m) => expect(moveById[m]).toBeDefined());
    });
    for (const row of Object.values(multiplier))
      expect(Object.values(row)).toHaveLength(4);
  });
});
