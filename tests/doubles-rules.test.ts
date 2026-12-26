import { describe, expect, it } from "vitest";
import { createDoubles, resolveDoubles } from "../packages/doubles/src/index";
import type { DoubleChoice } from "../packages/doubles/src/index";

describe("regras de duplas", () => {
  it("aplica ataques de área aos dois adversários", () => {
    const b = createDoubles(
      [
        ["geode", "bramble"],
        ["cinder", "emberling"],
      ],
      0,
    );
    const next = resolveDoubles(b, [
      [
        { move: "quake", target: 0 },
        { move: "root", target: 0 },
      ],
      [
        { move: "ash", target: 0 },
        { move: "ash", target: 0 },
      ],
    ]);
    expect(next.sides[1].team[0].hp).toBeLessThan(b.sides[1].team[0].hp);
    expect(next.sides[1].team[1].hp).toBeLessThan(b.sides[1].team[1].hp);
    expect(b.sides[1].team[0].hp).toBe(110);
  });

  it("cura o aliado e consome tônicos compartilhados", () => {
    const b = createDoubles(
      [
        ["bramble", "cinder"],
        ["geode", "emberling"],
      ],
      3,
    );
    b.sides[0].team[1].hp = 40;
    const enemy: [DoubleChoice, DoubleChoice] = [
      { move: "shell", target: 0 },
      { move: "ash", target: 0 },
    ];
    const healed = resolveDoubles(b, [
      [{ move: "dew", target: "ally" }, { item: true }],
      enemy,
    ]);
    expect(healed.sides[0].team[1].hp).toBe(40 + 25 + 28);
    expect(healed.sides[0].tonics).toBe(1);
    expect(() =>
      resolveDoubles(b, [[{ item: true }, { item: true }], enemy]),
    ).toThrow("Tônico inválido");
  });

  it("aplica clima, terreno e efeitos residuais de forma determinística", () => {
    const b = createDoubles(
      [
        ["cinder", "bramble"],
        ["geode", "emberling"],
      ],
      7,
    );
    b.sides[0].team[0].status = "scorch";
    b.sides[0].team[0].statusTurns = 2;
    const choices = [
      [
        { move: "flare", target: 0 },
        { move: "root", target: 0 },
      ],
      [
        { move: "shell", target: 0 },
        { move: "ash", target: 0 },
      ],
    ] satisfies [[DoubleChoice, DoubleChoice], [DoubleChoice, DoubleChoice]];
    const clear = resolveDoubles(
      { ...b, weather: "clear", terrain: "plain" },
      choices,
    );
    const hot = resolveDoubles(
      { ...b, weather: "heat", terrain: "plain" },
      choices,
    );
    expect(hot.sides[1].team[0].hp).toBeLessThan(clear.sides[1].team[0].hp);
    expect(clear.sides[0].team[0].hp).toBe(106);
    expect(clear.sides[0].team[0].statusTurns).toBe(1);
    expect(
      resolveDoubles({ ...b, weather: "heat", terrain: "plain" }, choices),
    ).toEqual(hot);
  });

  it("redireciona para o substituto após uma troca", () => {
    const b = createDoubles(
      [
        ["cinder", "bramble"],
        ["geode", "emberling", "tidefin"],
      ],
      0,
    );
    const next = resolveDoubles(b, [
      [
        { move: "pulse", target: 0 },
        { move: "root", target: 0 },
      ],
      [{ switchTo: 2 }, { move: "ash", target: 0 }],
    ]);
    expect(next.sides[1].slots[0]).toBe(2);
    expect(next.sides[1].team[0].hp).toBe(b.sides[1].team[0].hp);
    expect(next.sides[1].team[2].hp).toBeLessThan(b.sides[1].team[2].hp);
  });

  it("aplica bônus de terreno e proteção elemental", () => {
    const b = createDoubles(
      [
        ["geode", "bramble"],
        ["cinder", "emberling"],
      ],
      0,
    );
    const choices = [
      [
        { move: "quake", target: 0 },
        { move: "root", target: 0 },
      ],
      [
        { move: "ash", target: 0 },
        { move: "ash", target: 0 },
      ],
    ] satisfies [[DoubleChoice, DoubleChoice], [DoubleChoice, DoubleChoice]];
    const plain = resolveDoubles({ ...b, terrain: "plain" }, choices);
    const stone = resolveDoubles({ ...b, terrain: "stone" }, choices);
    expect(stone.sides[1].team[0].hp).toBeLessThan(plain.sides[1].team[0].hp);
    expect(stone.sides[1].team[1].hp).toBeLessThan(plain.sides[1].team[1].hp);
  });

  it("descarta a ação de quem foi derrotado e coloca um reserva", () => {
    const b = createDoubles(
      [
        ["cinder", "bramble"],
        ["geode", "emberling", "tidefin"],
      ],
      0,
    );
    b.sides[1].team[0].hp = 1;
    const next = resolveDoubles(b, [
      [
        { move: "pulse", target: 0 },
        { move: "root", target: 0 },
      ],
      [
        { move: "stone", target: 0 },
        { move: "ash", target: 0 },
      ],
    ]);
    expect(next.sides[1].team[0].hp).toBe(0);
    expect(next.sides[1].slots[0]).toBe(2);
    expect(next.sides[1].team[0].uses.stone).toBe(
      b.sides[1].team[0].uses.stone,
    );
  });
});
