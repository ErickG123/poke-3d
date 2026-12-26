import { describe, expect, it } from "vitest";
import { creatures, moves } from "../packages/catalog/src/index";
import { createBattle, resolve } from "../packages/battle-engine/src/index";

describe("cobertura dos movimentos", () => {
  for (const move of moves) {
    it(move.id + " resolve com dono e consome um uso", () => {
      const owner = creatures.find((c) => c.moves.includes(move.id));
      expect(owner).toBeDefined();
      const battle = createBattle([[owner!.id], ["cinder"]], 47);
      battle.sides[0].team[0].hp = Math.floor(owner!.hp / 2);
      const result = resolve(battle, [
        { kind: "attack", move: move.id },
        { kind: "attack", move: "ash" },
      ]);
      expect(result.sides[0].team[0].uses[move.id]).toBe(move.uses - 1);
      expect(
        result.events.some(
          (e) => e.kind === "attack" && e.detail === move.name,
        ),
      ).toBe(true);
      expect(
        result.events.some((e) =>
          ["damage", "miss", "guard", "heal"].includes(e.kind),
        ),
      ).toBe(true);
      expect(
        resolve(battle, [
          { kind: "attack", move: move.id },
          { kind: "attack", move: "ash" },
        ]),
      ).toEqual(result);
    });
  }
});
