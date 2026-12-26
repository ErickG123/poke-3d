import { describe, it, expect } from "vitest";
import {
  createBattle,
  resolve,
  active,
  bot,
  legal,
} from "../packages/battle-engine/src/index";
const teams: [string[], string[]] = [
  ["cinder", "bramble", "tidefin"],
  ["geode", "zephyr", "emberling"],
];
describe("motor determinístico", () => {
  it("aplica itens, condições e habilidade sem alterar o estado original", () => {
    const b = createBattle([["cinder"], ["bramble"]], 42);
    b.sides[0].team[0].hp = 70;
    b.sides[0].team[0].status = "scorch";
    b.sides[0].team[0].statusTurns = 1;
    const next = resolve(b, [
      { kind: "item" },
      { kind: "attack", move: "root" },
    ]);
    expect(next.sides[0].tonics).toBe(1);
    expect(next.sides[0].team[0].hp).toBe(91);
    expect(next.sides[0].team[0].status).toBeUndefined();
    expect(b.sides[0].team[0].hp).toBe(70);
    expect(["clear", "heat", "mist"]).toContain(next.weather);
  });
  it("rejeita equipes e escolhas inválidas sem mutação", () => {
    expect(() => createBattle([["unknown"], ["cinder"]], 1)).toThrow();
    const b = createBattle(teams, 3),
      before = JSON.stringify(b);
    expect(legal(b, 0, { kind: "attack", move: "unknown" })).toBe(false);
    expect(() =>
      resolve(b, [{ kind: "attack", move: "unknown" }, bot(b, 1)]),
    ).toThrow();
    expect(JSON.stringify(b)).toBe(before);
  });
  it("repete entradas e eventos com a mesma seed", () => {
    const run = () => {
      let b = createBattle(teams, 123);
      for (let i = 0; i < 8 && b.phase === "choosing"; i++)
        b = resolve(b, [bot(b, 0), bot(b, 1)]);
      return b;
    };
    expect(run()).toEqual(run());
  });
  it("simula 1000 partidas completas com invariantes", () => {
    for (let seed = 0; seed < 1000; seed++) {
      let b = createBattle(teams, seed),
        turns = 0;
      while (b.phase === "choosing" && turns++ < 200) {
        b = resolve(b, [bot(b, 0), bot(b, 1)]);
        for (const s of b.sides) {
          if (b.phase === "choosing")
            expect(s.team[s.active].hp).toBeGreaterThan(0);
          for (const f of s.team) expect(f.hp).toBeGreaterThanOrEqual(0);
        }
      }
      expect(b.phase, "seed " + seed).toBe("finished");
      expect(b.events.every((e, i) => e.seq === i)).toBe(true);
    }
  }, 120000);
  it("permite troca e desistência", () => {
    const b = createBattle(teams, 5);
    expect(legal(b, 0, { kind: "switch", index: 1 })).toBe(true);
    const next = resolve(b, [{ kind: "switch", index: 1 }, bot(b, 1)]);
    expect(active(next, 0).id).toBe("bramble");
    expect(resolve(next, [{ kind: "surrender" }, bot(next, 1)]).winner).toBe(1);
  });
});
