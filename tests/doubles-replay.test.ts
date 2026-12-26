import { describe, expect, it } from "vitest";
import {
  createDoubles,
  doubleBot,
  resolveDoubles,
} from "../packages/doubles/src/index";
import {
  makeDoublesReplay,
  doublesReplayFrames,
} from "../packages/replay/src/index";
import type { DoublesTurn } from "../packages/replay/src/index";

describe("replay de duplas", () => {
  it("reconstrói turnos e rejeita adulteração", () => {
    const teams: [string[], string[]] = [
      ["cinder", "bramble", "tidefin"],
      ["geode", "zephyr", "emberling"],
    ];
    let battle = createDoubles(teams, 319);
    const turns: DoublesTurn[] = [];
    for (let i = 0; i < 200 && battle.winner === null; i++) {
      const turn: DoublesTurn = [doubleBot(battle, 0), doubleBot(battle, 1)];
      turns.push(turn);
      battle = resolveDoubles(battle, turn);
    }
    expect(battle.winner).not.toBeNull();
    const replay = makeDoublesReplay(319, "forest", teams, turns, battle);
    expect(doublesReplayFrames(replay).at(-1)).toEqual(battle);
    expect(() =>
      doublesReplayFrames({ ...replay, digest: "00000000" }),
    ).toThrow();
  });
  it("reproduz encerramento por tempo", () => {
    const teams: [string[], string[]] = [
      ["cinder", "bramble"],
      ["geode", "zephyr"],
    ];
    const initial = createDoubles(teams, 1);
    const final = { ...initial, winner: 0, log: ["Tempo esgotado"] };
    const replay = makeDoublesReplay(1, "forest", teams, [], final, 0);
    expect(doublesReplayFrames(replay).at(-1)).toEqual(final);
  });
});
