import { OnlineDoubles } from "./OnlineDoubles";
import { makeDoublesReplay } from "../../../packages/replay/src/index";
import type { DoublesTurn } from "../../../packages/replay/src/index";
import { useEffect, useRef, useState } from "react";
import { ArenaScene } from "../../../packages/renderer/src/index";
import {
  createDoubles,
  doubleBot,
  resolveDoubles,
  isAreaMove,
} from "../../../packages/doubles/src/index";
import type { DoubleChoice } from "../../../packages/doubles/src/index";
import { creatureById, moveById } from "../../../packages/catalog/src/index";
const teams: [string[], string[]] = [
  ["cinder", "bramble", "tidefin"],
  ["geode", "zephyr", "emberling"],
];
function LocalDoublesLab() {
  const recording = useRef<{ seed: number; turns: DoublesTurn[] }>({
    seed: 319,
    turns: [],
  });
  const [battle, setBattle] = useState(() => createDoubles(teams, 319)),
    [choices, setChoices] = useState<
      [DoubleChoice | null, DoubleChoice | null]
    >([null, null]),
    [error, setError] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const names = battle.sides.map((s) =>
    s.slots.map((i) => (i === null ? "" : s.team[i].id)),
  );
  useEffect(() => {
    if (!host.current) return;
    const scene = new ArenaScene(host.current, {
      arena: "forest",
      left: names[0][0],
      right: names[1][0],
      extra: [names[0][1], names[1][1]],
      quality: "high",
      reduced: false,
    });
    return () => scene.dispose();
  }, [names[0][0], names[0][1], names[1][0], names[1][1]]);
  function select(slot: number, choice: DoubleChoice | null) {
    setChoices((old) => {
      const n = [...old] as typeof old;
      n[slot] = choice;
      return n;
    });
  }
  function turn() {
    const defaults = doubleBot(battle, 0);
    try {
      const turnChoices: DoublesTurn = [
        [choices[0] ?? defaults[0], choices[1] ?? defaults[1]],
        doubleBot(battle, 1),
      ];
      const next = resolveDoubles(battle, turnChoices);
      recording.current.turns.push(turnChoices);
      setBattle(next);
      if (next.winner !== null) {
        const replay = makeDoublesReplay(
          recording.current.seed,
          "forest",
          teams,
          recording.current.turns,
          next,
        );
        try {
          const old = JSON.parse(
            localStorage.getItem("rift-doubles-replays") ?? "[]",
          );
          localStorage.setItem(
            "rift-doubles-replays",
            JSON.stringify([replay, ...old].slice(0, 10)),
          );
        } catch {
          /* Storage unavailable. */
        }
      }
      setChoices([null, null]);
      setError("");
    } catch {
      setError("Escolha inválida. Confira alvos e trocas.");
    }
  }
  return (
    <section className="studio-panel">
      <div className="section-toolbar">
        <b>
          Duplas · turno {battle.turn} · {battle.weather} / {battle.terrain}
        </b>
        <button
          className="outline"
          onClick={() => {
            const seed = Date.now() >>> 0;
            recording.current = { seed, turns: [] };
            setBattle(createDoubles(teams, seed));
            setChoices([null, null]);
          }}
        >
          Reiniciar
        </button>
      </div>
      <div className="mini-stage" ref={host} />
      <div className="cards">
        {battle.sides.map((s, side) => (
          <article className="content-card" key={side}>
            <h2>{side === 0 ? "Sua equipe" : "Bot"}</h2>
            {s.team.map((f, i) => (
              <p key={f.id}>
                {s.slots.includes(i) ? "● " : ""}
                {creatureById[f.id].name} · {f.hp} HP
              </p>
            ))}
          </article>
        ))}
      </div>
      {battle.winner === null ? (
        <>
          {battle.sides[0].slots.map((index, slot) => {
            if (index === null) return null;
            const f = battle.sides[0].team[index],
              c = creatureById[f.id];
            const value = choices[slot];
            return (
              <div className="section-toolbar" key={slot}>
                <b>{c.name}</b>
                <select
                  aria-label={"Ação " + c.name}
                  value={
                    value && "move" in value
                      ? value.move
                      : value && "switchTo" in value
                        ? "switch:" + value.switchTo
                        : value && "item" in value
                          ? "item"
                          : ""
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) select(slot, null);
                    else if (v === "item") select(slot, { item: true });
                    else if (v.startsWith("switch:"))
                      select(slot, { switchTo: Number(v.slice(7)) });
                    else
                      select(slot, {
                        move: v,
                        target:
                          moveById[v]?.effect === "heal" &&
                          value &&
                          "target" in value &&
                          value.target === "ally"
                            ? "ally"
                            : 0,
                      });
                  }}
                >
                  <option value="">Automático</option>
                  <option
                    value="item"
                    disabled={battle.sides[0].tonics <= 0 || f.hp >= c.hp}
                  >
                    Tônico
                  </option>
                  {c.moves
                    .filter((m) => f.uses[m] > 0)
                    .map((m) => (
                      <option value={m} key={m}>
                        {moveById[m].name}
                        {isAreaMove(m) ? " · área" : ""}
                      </option>
                    ))}
                  {battle.sides[0].team.map((t, i) =>
                    t.hp > 0 && !battle.sides[0].slots.includes(i) ? (
                      <option value={"switch:" + i} key={i}>
                        Trocar por {creatureById[t.id].name}
                      </option>
                    ) : null,
                  )}
                </select>
                <select
                  aria-label={"Alvo de " + c.name}
                  disabled={
                    !!value &&
                    (!("move" in value) ||
                      isAreaMove(value.move) ||
                      moveById[value.move]?.effect === "guard")
                  }
                  value={value && "target" in value ? value.target : 0}
                  onChange={(e) =>
                    select(slot, {
                      move:
                        value && "move" in value
                          ? value.move
                          : (c.moves.find((m) => f.uses[m] > 0) ?? ""),
                      target:
                        e.target.value === "ally"
                          ? "ally"
                          : (Number(e.target.value) as 0 | 1),
                    })
                  }
                >
                  {value &&
                  "move" in value &&
                  moveById[value.move]?.effect === "heal" ? (
                    <option value={0}>Próprio</option>
                  ) : (
                    names[1].map((id, i) =>
                      id ? (
                        <option value={i} key={i}>
                          {creatureById[id].name}
                        </option>
                      ) : null,
                    )
                  )}
                  {value &&
                    "move" in value &&
                    moveById[value.move]?.effect === "heal" &&
                    battle.sides[0].slots[1 - slot] !== null && (
                      <option value="ally">Aliado</option>
                    )}
                </select>
              </div>
            );
          })}
          <button className="primary" onClick={turn}>
            Resolver turno
          </button>
        </>
      ) : (
        <h2>
          {battle.winner === 0
            ? "Vitória"
            : battle.winner === 1
              ? "Derrota"
              : "Empate"}
        </h2>
      )}
      {error && <p className="error">{error}</p>}
      <div className="log">
        {battle.log.slice(-10).map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </section>
  );
}

export function DoublesLab() {
  const [mode, setMode] = useState<"local" | "online">("local");
  return (
    <>
      <div className="view-switch">
        <button
          aria-pressed={mode === "local"}
          onClick={() => setMode("local")}
        >
          Contra bot
        </button>
        <button
          aria-pressed={mode === "online"}
          onClick={() => setMode("online")}
        >
          Duplas online
        </button>
      </div>
      {mode === "local" ? <LocalDoublesLab /> : <OnlineDoubles />}
    </>
  );
}
