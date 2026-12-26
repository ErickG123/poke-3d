import {
  creatureById,
  moveById,
  multiplier,
  catalogOf,
  sameCatalog,
  OriginalCatalog,
  catalogCreatures,
} from "../../catalog/src/index";
import type { Creature, CatalogRef } from "../../catalog/src/index";
export const RULES_VERSION = "1.2.0";
export interface Fighter {
  id: string;
  hp: number;
  uses: Record<string, number>;
  guard: boolean;
  status?: "scorch" | "chill";
  statusTurns?: number;
  wardUsed?: boolean;
}
export interface Side {
  team: Fighter[];
  active: number;
  tonics: number;
}
export type Choice =
  | { kind: "attack"; move: string }
  | { kind: "switch"; index: number }
  | { kind: "surrender" }
  | { kind: "item" }
  | { kind: "struggle" };
export interface BattleEvent {
  version: 1;
  seq: number;
  turn: number;
  kind:
    | "attack"
    | "damage"
    | "heal"
    | "guard"
    | "switch"
    | "faint"
    | "end"
    | "miss"
    | "status";
  side: number;
  detail: string;
  amount?: number;
}
export interface Battle {
  version: 1;
  seed: number;
  rng: number;
  turn: number;
  sides: [Side, Side];
  phase: "choosing" | "finished";
  winner: number | null;
  events: BattleEvent[];
  weather: "clear" | "heat" | "mist";
  terrain: "plain" | "grove" | "stone";
  catalog?: CatalogRef;
}
export function createBattle(
  teams: [string[], string[]],
  seed: number,
): Battle {
  const catalog = catalogOf(teams[0][0]);
  catalogCreatures(catalog);
  if (teams.flat().some((id) => !sameCatalog(catalogOf(id), catalog)))
    throw Error("Catálogos incompatíveis");
  const make = (ids: string[]): Side => {
    if (ids.length < 1 || ids.length > 3 || new Set(ids).size !== ids.length)
      throw Error("Equipe inválida");
    return {
      active: 0,
      tonics: 2,
      team: ids.map((id) => {
        const c = creatureById[id];
        if (!c) throw Error("Criatura desconhecida");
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
    version: 1,
    seed: seed >>> 0,
    rng: seed >>> 0,
    turn: 1,
    sides: [make(teams[0]), make(teams[1])],
    phase: "choosing",
    winner: null,
    events: [],
    weather: (["clear", "heat", "mist"] as const)[(seed >>> 0) % 3],
    terrain: (["plain", "grove", "stone"] as const)[((seed >>> 0) >>> 2) % 3],
    ...(!sameCatalog(catalog, OriginalCatalog) ? { catalog } : {}),
  };
}
export function definition(f: Fighter): Creature {
  return creatureById[f.id];
}
export function active(b: Battle, s: number): Fighter {
  return b.sides[s].team[b.sides[s].active];
}
export function legal(b: Battle, s: number, c: Choice): boolean {
  if (b.catalog) catalogCreatures(b.catalog);
  if (b.phase !== "choosing" || (s !== 0 && s !== 1)) return false;
  const f = active(b, s);
  if (c.kind === "surrender") return true;
  if (c.kind === "item")
    return b.sides[s].tonics > 0 && f.hp < definition(f).hp;
  if (c.kind === "switch")
    return (
      Number.isInteger(c.index) &&
      c.index !== b.sides[s].active &&
      !!b.sides[s].team[c.index] &&
      b.sides[s].team[c.index].hp > 0
    );
  if (c.kind === "struggle") return !Object.values(f.uses).some((v) => v > 0);
  return definition(f).moves.includes(c.move) && f.uses[c.move] > 0;
}
export function resolve(original: Battle, choices: [Choice, Choice]): Battle {
  if (!legal(original, 0, choices[0]) || !legal(original, 1, choices[1]))
    throw Error("Ação inválida");
  const b: Battle = structuredClone(original);
  const rand = () => {
    b.rng = (Math.imul(1664525, b.rng) + 1013904223) >>> 0;
    return b.rng / 4294967296;
  };
  const emit = (
    kind: BattleEvent["kind"],
    side: number,
    detail: string,
    amount?: number,
  ) =>
    b.events.push({
      version: 1,
      seq: b.events.length,
      turn: b.turn,
      kind,
      side,
      detail,
      amount,
    });
  const end = (winner: number) => {
    b.phase = "finished";
    b.winner = winner;
    emit("end", winner, "Fim da batalha");
  };
  if (choices.some((c) => c.kind === "surrender")) {
    end(
      choices[0].kind === "surrender" && choices[1].kind === "surrender"
        ? -1
        : choices[0].kind === "surrender"
          ? 1
          : 0,
    );
    return b;
  }
  const priority = (c: Choice) =>
    c.kind === "switch"
      ? 6
      : c.kind === "item"
        ? 5
        : c.kind === "attack"
          ? moveById[c.move].priority
          : 0;
  const diff =
    priority(choices[0]) - priority(choices[1]) ||
    speed(active(b, 0)) - speed(active(b, 1));
  const first = diff === 0 ? (rand() < 0.5 ? 0 : 1) : diff > 0 ? 0 : 1;
  for (const s of [0, 1]) active(b, s).guard = false;
  for (const s of [first, 1 - first]) {
    const c = choices[s],
      f = active(b, s),
      target = active(b, 1 - s);
    if (f.hp <= 0) continue;
    if (c.kind === "switch") {
      b.sides[s].active = c.index;
      emit("switch", s, definition(active(b, s)).name);
      continue;
    }
    if (c.kind === "item") {
      const n = Math.min(25, definition(f).hp - f.hp);
      b.sides[s].tonics--;
      f.hp += n;
      emit("heal", s, "Tônico", n);
      continue;
    }
    if (c.kind === "surrender") continue;
    const m = c.kind === "attack" ? moveById[c.move] : null;
    if (m) f.uses[m.id]--;
    emit("attack", s, m?.name ?? "Investida");
    if (m && m.effect === "guard") {
      f.guard = true;
      emit("guard", s, "Defesa ativa");
      continue;
    }
    if (m && m.effect === "heal") {
      const n = Math.min(
        Math.ceil(definition(f).hp * 0.25),
        definition(f).hp - f.hp,
      );
      f.hp += n;
      emit("heal", s, "Recuperação", n);
      continue;
    }
    if (rand() > (m?.accuracy ?? 1)) {
      emit("miss", s, "Errou");
      continue;
    }
    const a = definition(f),
      d = definition(target);
    const critical = rand() < 0.08 ? 1.5 : 1;
    const ward = !target.wardUsed && m?.element === d.element;
    if (ward) target.wardUsed = true;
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
    const amount = Math.max(
      1,
      Math.round(
        (((m?.power ?? 25) * a.attack) / d.defense) *
          0.48 *
          (m ? multiplier[m.element][d.element] : 1) *
          critical *
          (0.9 + rand() * 0.2) *
          (target.guard ? 0.5 : 1) *
          (ward ? 0.8 : 1) *
          weather *
          terrain,
      ),
    );
    const damage = Math.min(target.hp, amount);
    target.hp -= damage;
    emit("damage", 1 - s, critical > 1 ? "Crítico" : "Dano", damage);
    if (target.hp > 0 && !target.status && m) {
      const status =
        m.status ??
        (["spark", "flare", "kiln", "sunring"].includes(m.id)
          ? "scorch"
          : ["jet", "tide", "undertow", "rain"].includes(m.id)
            ? "chill"
            : null);
      if (status && rand() < 0.2) {
        target.status = status;
        target.statusTurns = 3;
        emit("status", 1 - s, status === "scorch" ? "Queimadura" : "Frio");
      }
    }
    if (target.hp === 0) {
      emit("faint", 1 - s, d.name);
      const next = b.sides[1 - s].team.findIndex((x) => x.hp > 0);
      if (next < 0) {
        end(s);
        return b;
      }
      b.sides[1 - s].active = next;
      emit("switch", 1 - s, definition(active(b, 1 - s)).name);
      // A replacement does not execute the defeated fighter's queued action.
      if (s === first) break;
    }
  }
  // Apply residual effects simultaneously before selecting replacements.
  for (const side of [0, 1]) {
    const f = active(b, side);
    if (f.status === "scorch" && f.hp > 0) {
      const n = Math.min(4, f.hp);
      f.hp -= n;
      emit("damage", side, "Queimadura", n);
    }
    if (f.statusTurns && --f.statusTurns <= 0) {
      delete f.status;
      delete f.statusTurns;
    }
    if (f.hp > 0 && definition(f).element === "flora") {
      const n = Math.min(2, definition(f).hp - f.hp);
      if (n > 0) {
        f.hp += n;
        emit("heal", side, "Seiva natural", n);
      }
    }
  }
  const remaining = b.sides.map((side) => side.team.some((f) => f.hp > 0));
  if (!remaining[0] || !remaining[1]) {
    end(remaining[0] ? 0 : remaining[1] ? 1 : -1);
    return b;
  }
  for (const side of [0, 1]) {
    if (active(b, side).hp > 0) continue;
    emit("faint", side, definition(active(b, side)).name);
    b.sides[side].active = b.sides[side].team.findIndex((f) => f.hp > 0);
    emit("switch", side, definition(active(b, side)).name);
  }
  b.turn++;
  return b;
}
function speed(f: Fighter) {
  return definition(f).speed * (f.status === "chill" ? 0.8 : 1);
}
export function bot(b: Battle, s: number): Choice {
  const f = active(b, s),
    d = definition(active(b, 1 - s));
  const options = definition(f).moves.filter((id) => f.uses[id] > 0);
  if (!options.length) return { kind: "struggle" };
  const score = (id: string) => {
    const m = moveById[id];
    return m.effect === "damage"
      ? m.power * m.accuracy * multiplier[m.element][d.element]
      : m.effect === "heal" && f.hp < definition(f).hp * 0.45
        ? 36
        : 0;
  };
  options.sort((a, b) => score(b) - score(a));
  return { kind: "attack", move: options[0] };
}
