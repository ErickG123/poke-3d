import { describe, it, expect } from "vitest";
import {
  createDoubles,
  doubleBot,
  resolveDoubles,
} from "../packages/doubles/src/index";
import { bracket, advance, elo } from "../packages/competition/src/index";
import {
  createBattle,
  resolve,
  bot,
} from "../packages/battle-engine/src/index";
import { makeReplay, replayFrames } from "../packages/replay/src/index";
import { validateEffects, effects } from "../packages/effects/src/index";
import { moves } from "../packages/catalog/src/index";
describe("recursos avançados", () => {
  it("resolve duplas com equipes completas e alvos válidos", () => {
    for (let seed = 0; seed < 100; seed++) {
      const t: [string[], string[]] = [
        ["cinder", "bramble", "tidefin", "coil", "moth", "stag"],
        ["geode", "zephyr", "emberling", "basalt", "jelly", "burrow"],
      ];
      let b = createDoubles(t, seed),
        n = 0;
      while (b.winner === null && n++ < 250)
        b = resolveDoubles(b, [doubleBot(b, 0), doubleBot(b, 1)]);
      expect(b.winner).not.toBeNull();
      for (const s of b.sides)
        for (const i of s.slots)
          if (i !== null) expect(s.team[i].hp).toBeGreaterThan(0);
    }
  }, 30000);
  it("avança torneios com folgas e calcula Elo conservando pontos", () => {
    for (const n of [3, 4, 8]) {
      let m = bracket(Array.from({ length: n }, (_, i) => String(i)));
      for (let i = 0; i < 10; i++) {
        const next = m.find((x) => !x.winner && x.players.every(Boolean));
        if (!next) break;
        m = advance(m, next.id, next.players[0]!);
      }
      expect(m.at(-1)?.winner).toBeTruthy();
    }
    expect(elo(1000, 1000, 1)).toEqual([1012, 988]);
  });
  it("reconstrói replay e rejeita adulteração", () => {
    const teams: [string[], string[]] = [["cinder"], ["geode"]],
      seed = 8,
      choices: Parameters<typeof makeReplay>[3] = [];
    let b = createBattle(teams, seed);
    while (b.phase === "choosing" && choices.length < 200) {
      const pair: [ReturnType<typeof bot>, ReturnType<typeof bot>] = [
        bot(b, 0),
        bot(b, 1),
      ];
      choices.push(pair);
      b = resolve(b, pair);
    }
    const r = makeReplay(seed, "forest", teams, choices, b);
    expect(replayFrames(r).at(-1)).toEqual(b);
    expect(() => replayFrames({ ...r, digest: "00000000" })).toThrow();
  });
  it("cobre todos os efeitos", () => {
    expect(validateEffects()).toBe(true);
    expect(Object.keys(effects)).toHaveLength(moves.length);
  });
});
