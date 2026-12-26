import {
  creatureById,
  moveById,
  multiplier,
  catalogOf,
  sameCatalog,
  OriginalCatalog,
} from "../../catalog/src/index";
import type { Fighter } from "../../battle-engine/src/index";
export type DoubleChoice =
  | { move: string; target: 0 | 1 | "ally" }
  | { switchTo: number }
  | { item: true };
export interface DoubleSide {
  team: Fighter[];
  slots: (number | null)[];
  tonics: number;
}
export interface Doubles {
  seed: number;
  turn: number;
  sides: [DoubleSide, DoubleSide];
  winner: number | null;
  log: string[];
  weather: "clear" | "heat" | "mist";
  terrain: "plain" | "grove" | "stone";
}
const areaMoves = new Set([
  "quake",
  "tide",
  "bloom",
  "fault",
  "sunring",
  "rain",
  "pollen",
]);
export function isAreaMove(move: string): boolean {
  return areaMoves.has(move);
}
export function createDoubles(
  teams: [string[], string[]],
  seed: number,
): Doubles {
  if (teams.flat().some((id) => !sameCatalog(catalogOf(id), OriginalCatalog)))
    throw Error("Duplas disponíveis apenas no catálogo original");
  const make = (ids: string[]): DoubleSide => {
    if (ids.length < 2 || ids.length > 6 || new Set(ids).size !== ids.length)
      throw Error("Equipe de duplas inválida");
    return {
      slots: [0, 1],
      tonics: 2,
      team: ids.map((id) => {
        const c = creatureById[id];
        if (!c) throw Error("Criatura inválida");
        return {
          id,
          hp: c.hp,
          guard: false,
          uses: Object.fromEntries(c.moves.map((m) => [m, moveById[m].uses])),
        };
      }),
    };
  };
  return {
    seed: seed >>> 0,
    turn: 1,
    sides: [make(teams[0]), make(teams[1])],
    winner: null,
    log: [],
    weather: (["clear", "heat", "mist"] as const)[(seed >>> 0) % 3],
    terrain: (["plain", "grove", "stone"] as const)[((seed >>> 0) >>> 2) % 3],
  };
}
export function doubleBot(
  b: Doubles,
  side: 0 | 1,
): [DoubleChoice | null, DoubleChoice | null] {
  const enemy = b.sides[1 - side];
  return [0, 1].map((slot) => {
    const i = b.sides[side].slots[slot];
    if (i === null) return null;
    const f = b.sides[side].team[i],
      target = enemy.slots[0] !== null ? 0 : 1;
    const options = creatureById[f.id].moves.filter(
      (m) => f.uses[m] > 0 && moveById[m].effect === "damage",
    );
    const fallback = creatureById[f.id].moves.find((m) => f.uses[m] > 0);
    return {
      move:
        options.sort(
          (a, b) =>
            moveById[b].power * moveById[b].accuracy -
            moveById[a].power * moveById[a].accuracy,
        )[0] ??
        fallback ??
        "",
      target,
    } as DoubleChoice;
  }) as [DoubleChoice | null, DoubleChoice | null];
}
export function resolveDoubles(
  original: Doubles,
  choices: [
    [DoubleChoice | null, DoubleChoice | null],
    [DoubleChoice | null, DoubleChoice | null],
  ],
): Doubles {
  if (original.winner !== null) throw Error("Partida encerrada");
  const b = structuredClone(original),
    queue: {
      side: 0 | 1;
      slot: number;
      index: number;
      choice: DoubleChoice;
      priority: number;
      speed: number;
    }[] = [];
  const rand = () => {
    b.seed = (Math.imul(1664525, b.seed) + 1013904223) >>> 0;
    return b.seed / 4294967296;
  };
  for (const side of [0, 1] as const) {
    const switches = new Set<number>();
    let items = 0;
    for (let slot = 0; slot < 2; slot++) {
      const index = b.sides[side].slots[slot],
        choice = choices[side][slot];
      if (index === null) {
        if (choice !== null) throw Error("Slot vazio");
        continue;
      }
      if (!choice) throw Error("Escolha ausente");
      const f = b.sides[side].team[index],
        c = creatureById[f.id];
      if ("item" in choice) {
        items++;
        if (items > b.sides[side].tonics || f.hp >= c.hp)
          throw Error("Tônico inválido");
      } else if ("switchTo" in choice) {
        const n = choice.switchTo;
        if (
          !Number.isInteger(n) ||
          !b.sides[side].team[n] ||
          b.sides[side].team[n].hp <= 0 ||
          b.sides[side].slots.includes(n) ||
          switches.has(n)
        )
          throw Error("Troca inválida");
        switches.add(n);
      } else if (
        (choice.move !== "" && !c.moves.includes(choice.move)) ||
        (choice.move !== "" && f.uses[choice.move] <= 0) ||
        ![0, 1, "ally"].includes(choice.target) ||
        (choice.target === "ally" &&
          (moveById[choice.move]?.effect !== "heal" ||
            b.sides[side].slots[1 - slot] === null)) ||
        (choice.move === "" && Object.values(f.uses).some((v) => v > 0))
      )
        throw Error("Movimento inválido");
      queue.push({
        side,
        slot,
        index,
        choice,
        priority:
          "switchTo" in choice
            ? 6
            : "item" in choice
              ? 5
              : (moveById[choice.move]?.priority ?? 0),
        speed: c.speed * (f.status === "chill" ? 0.8 : 1),
      });
    }
  }
  for (const side of b.sides) side.team.forEach((f) => (f.guard = false));
  const ordered = queue
    .map((q) => ({ ...q, tie: rand() }))
    .sort(
      (a, c) => c.priority - a.priority || c.speed - a.speed || a.tie - c.tie,
    );
  for (const q of ordered) {
    const side = b.sides[q.side],
      f = side.team[q.index];
    if (f.hp <= 0 || side.slots[q.slot] !== q.index) continue;
    if ("switchTo" in q.choice) {
      side.slots[q.slot] = q.choice.switchTo;
      b.log.push(
        creatureById[side.team[q.choice.switchTo].id].name + " entrou",
      );
      continue;
    }
    if ("item" in q.choice) {
      side.tonics--;
      f.hp = Math.min(creatureById[f.id].hp, f.hp + 25);
      b.log.push(creatureById[f.id].name + " · Tônico");
      continue;
    }
    const m = moveById[q.choice.move],
      a = creatureById[f.id];
    if (m) f.uses[m.id]--;
    b.log.push(a.name + " · " + (m?.name ?? "Investida"));
    if (m?.effect === "guard") {
      f.guard = true;
      continue;
    }
    if (m?.effect === "heal") {
      const allyIndex = side.slots[1 - q.slot];
      const recipient =
        q.choice.target === "ally" &&
        allyIndex !== null &&
        side.team[allyIndex].hp > 0
          ? side.team[allyIndex]
          : f;
      const max = creatureById[recipient.id].hp;
      recipient.hp = Math.min(max, recipient.hp + Math.ceil(max * 0.25));
      b.log.push(creatureById[recipient.id].name + " recuperou energia");
      continue;
    }
    const enemy = b.sides[1 - q.side];
    const target = q.choice.target === "ally" ? 0 : q.choice.target;
    let ix = enemy.slots[target];
    if (ix === null || enemy.team[ix].hp <= 0)
      ix = enemy.slots.find((i) => i !== null && enemy.team[i].hp > 0) ?? null;
    const area = m && isAreaMove(m.id);
    const targets = area
      ? enemy.slots.filter(
          (i): i is number => i !== null && enemy.team[i].hp > 0,
        )
      : ix === null
        ? []
        : [ix];
    for (const index of targets) {
      if (rand() > (m?.accuracy ?? 1)) continue;
      const d = enemy.team[index],
        def = creatureById[d.id];
      const critical = rand() < 0.08 ? 1.5 : 1;
      const ward = !d.wardUsed && m?.element === def.element;
      if (ward) d.wardUsed = true;
      const weather =
        (b.weather === "heat" && m?.element === "brasa") ||
        (b.weather === "mist" && m?.element === "maré")
          ? 1.1
          : 1;
      const terrain =
        (b.terrain === "grove" && m?.element === "flora") ||
        (b.terrain === "stone" && m?.element === "mineral")
          ? 1.1
          : 1;
      const damage = Math.max(
        1,
        Math.round(
          (((m?.power ?? 25) * a.attack) / def.defense) *
            0.48 *
            (m ? multiplier[m.element][def.element] : 1) *
            critical *
            (ward ? 0.8 : 1) *
            weather *
            terrain *
            (0.9 + rand() * 0.2) *
            (d.guard ? 0.5 : 1),
        ),
      );
      d.hp = Math.max(0, d.hp - damage);
      b.log.push(
        def.name +
          " · " +
          damage +
          " de dano" +
          (critical > 1 ? " crítico" : ""),
      );
      if (d.hp > 0 && !d.status && m) {
        const status = ["spark", "flare", "kiln", "sunring"].includes(m.id)
          ? "scorch"
          : ["jet", "tide", "undertow", "rain"].includes(m.id)
            ? "chill"
            : null;
        if (status && rand() < 0.2) {
          d.status = status;
          d.statusTurns = 3;
          b.log.push(
            def.name + (status === "scorch" ? " · Queimadura" : " · Frio"),
          );
        }
      }
      if (!d.hp) b.log.push(def.name + " derrotado");
    }
  }
  for (const side of b.sides)
    for (const index of side.slots) {
      if (index === null) continue;
      const f = side.team[index],
        c = creatureById[f.id];
      if (f.status === "scorch" && f.hp > 0) {
        f.hp = Math.max(0, f.hp - 4);
        b.log.push(c.name + " · Queimadura");
      }
      if (f.statusTurns && --f.statusTurns <= 0) {
        delete f.status;
        delete f.statusTurns;
      }
      if (f.hp > 0 && c.element === "flora") f.hp = Math.min(c.hp, f.hp + 2);
    }
  for (const side of b.sides) {
    for (let slot = 0; slot < 2; slot++) {
      const i = side.slots[slot];
      if (i !== null && side.team[i].hp > 0) continue;
      const next = side.team.findIndex(
        (f, n) => f.hp > 0 && !side.slots.includes(n),
      );
      side.slots[slot] = next < 0 ? null : next;
    }
  }
  const alive = b.sides.map((s) => s.team.some((f) => f.hp > 0));
  if (!alive[0] || !alive[1]) b.winner = alive[0] ? 0 : alive[1] ? 1 : -1;
  else b.turn++;
  return b;
}
export const DOUBLES_RULES_VERSION = "2.0.0";
