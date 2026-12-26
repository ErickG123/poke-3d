import { useEffect, useRef, useState } from "react";
import { ArenaScene } from "../../../packages/renderer/src/index";
import { doubleBot, isAreaMove } from "../../../packages/doubles/src/index";
import type {
  Doubles,
  DoubleChoice,
} from "../../../packages/doubles/src/index";
import {
  creatureById,
  creatures,
  moveById,
} from "../../../packages/catalog/src/index";
import { cloud } from "./cloud";
import { CloudDoublesSocket } from "./cloud-doubles-socket";
interface Snapshot {
  code: string;
  side: number;
  battle: Doubles | null;
  submitted: boolean;
}
const initialTeam = ["cinder", "bramble", "tidefin", "coil", "moth", "stag"];
export function OnlineDoubles() {
  const socket = useRef<WebSocket | null>(null),
    session = useRef<{ code: string; token: string } | null>(null),
    retry = useRef<ReturnType<typeof setTimeout> | null>(null),
    closed = useRef(false);
  const host = useRef<HTMLDivElement>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null),
    [code, setCode] = useState(""),
    [status, setStatus] = useState("Desconectado"),
    [error, setError] = useState("");
  const [choices, setChoices] = useState<
    [DoubleChoice | null, DoubleChoice | null]
  >([null, null]);
  const [team, setTeam] = useState(initialTeam);
  function send(m: object) {
    socket.current?.send(
      JSON.stringify({ version: 1, id: crypto.randomUUID(), ...m }),
    );
  }
  function connect(command?: object) {
    if (socket.current && socket.current.readyState <= WebSocket.OPEN) {
      if (command) send(command);
      return;
    }
    closed.current = false;
    const ws = cloud
      ? (new CloudDoublesSocket() as unknown as WebSocket)
      : new WebSocket(
          (location.protocol === "https:" ? "wss:" : "ws:") +
            "//" +
            location.host +
            "/socket",
        );
    socket.current = ws;
    setStatus("Conectando");
    setError("");
    ws.onopen = () => {
      setStatus("Conectado");
      if (session.current) send({ type: "d-resume", ...session.current });
      else if (command) send(command);
    };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === "d-session")
        session.current = { code: m.code, token: m.token };
      if (m.type === "d-snapshot") {
        setSnapshot((old) => {
          if (old?.battle?.turn !== m.battle?.turn) setChoices([null, null]);
          return m;
        });
      }
      if (m.type === "error") setError(m.message);
      if (m.type === "d-replay") {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(m.record)], { type: "application/json" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "rift-duplas-replay.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    };
    ws.onerror = () =>
      setError("Servidor indisponível. Execute npm run dev:full.");
    ws.onclose = () => {
      setStatus("Desconectado");
      if (!closed.current && session.current)
        retry.current = setTimeout(() => connect(), 1500);
    };
  }
  useEffect(
    () => () => {
      closed.current = true;
      if (retry.current) clearTimeout(retry.current);
      socket.current?.close();
    },
    [],
  );
  function leave() {
    closed.current = true;
    session.current = null;
    if (retry.current) clearTimeout(retry.current);
    if (socket.current?.readyState === WebSocket.OPEN)
      send({ type: "d-leave" });
    socket.current?.close();
    socket.current = null;
    setSnapshot(null);
    setStatus("Desconectado");
    setChoices([null, null]);
  }
  const b = snapshot?.battle,
    side = snapshot?.side ?? 0;
  const names = b
    ? b.sides.map((s) => s.slots.map((i) => (i === null ? "" : s.team[i].id)))
    : [];
  useEffect(() => {
    if (!host.current || !b) return;
    const scene = new ArenaScene(host.current, {
      arena: "forest",
      left: names[0][0],
      right: names[1][0],
      extra: [names[0][1], names[1][1]],
      quality: "low",
      reduced: false,
    });
    return () => scene.dispose();
  }, [!!b, names[0]?.[0], names[0]?.[1], names[1]?.[0], names[1]?.[1]]);
  function choose(slot: number, choice: DoubleChoice | null) {
    setChoices((old) => {
      const next = [...old] as typeof old;
      next[slot] = choice;
      return next;
    });
  }
  function submit() {
    if (!b) return;
    const defaults = doubleBot(b, side as 0 | 1);
    send({
      type: "d-choice",
      turn: b.turn,
      choices: [choices[0] ?? defaults[0], choices[1] ?? defaults[1]],
    });
  }
  return (
    <section className="studio-panel">
      <div className="section-toolbar">
        <b>Duplas online · {status}</b>
        {snapshot && (
          <button className="outline" onClick={leave}>
            Sair
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {!snapshot ? (
        <>
          <label>Equipe · {team.length}/6</label>
          <div className="cards">
            {creatures.map((c) => (
              <label key={c.id}>
                <input
                  type="checkbox"
                  checked={team.includes(c.id)}
                  disabled={
                    team.includes(c.id) ? team.length <= 2 : team.length >= 6
                  }
                  onChange={(e) =>
                    setTeam((old) =>
                      e.target.checked
                        ? [...old, c.id]
                        : old.filter((id) => id !== c.id),
                    )
                  }
                />
                {c.name}
              </label>
            ))}
          </div>
          <button
            className="primary"
            disabled={status === "Conectando"}
            onClick={() => connect({ type: "d-create", team })}
          >
            Criar sala de duplas
          </button>
          <label>
            Código{" "}
            <input
              value={code}
              maxLength={6}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <button
            className="outline"
            disabled={code.length !== 6}
            onClick={() => connect({ type: "d-watch", code })}
          >
            Assistir
          </button>{" "}
          <button
            className="primary"
            disabled={code.length !== 6}
            onClick={() => connect({ type: "d-join", code, team })}
          >
            Entrar
          </button>
        </>
      ) : (
        <>
          <h2>Sala {snapshot.code}</h2>
          {!b ? (
            <p>Aguardando segundo jogador.</p>
          ) : (
            <>
              <p>
                Turno {b.turn} · {b.weather} / {b.terrain}
              </p>
              <div className="mini-stage" ref={host} />
              <div className="cards">
                {b.sides.map((s, i) => (
                  <article className="content-card" key={i}>
                    <h2>Lado {i + 1}</h2>
                    {s.team.map((f, n) => (
                      <p key={f.id}>
                        {s.slots.includes(n) ? "● " : ""}
                        {creatureById[f.id].name} · {f.hp} HP
                      </p>
                    ))}
                  </article>
                ))}
              </div>
              {b.winner !== null ? (
                <>
                  <h2>
                    {b.winner === -1
                      ? "Empate"
                      : side < 0
                        ? "Partida encerrada"
                        : b.winner === side
                          ? "Vitória"
                          : "Derrota"}
                  </h2>
                  <button
                    className="outline"
                    onClick={() => send({ type: "d-replay" })}
                  >
                    Exportar replay de duplas
                  </button>
                </>
              ) : side < 0 ? (
                <p>Espectador · somente leitura</p>
              ) : snapshot.submitted ? (
                <p>Aguardando o outro jogador.</p>
              ) : (
                <>
                  {b.sides[side].slots.map((i, slot) => {
                    if (i === null) return null;
                    const f = b.sides[side].team[i],
                      c = creatureById[f.id],
                      v = choices[slot];
                    return (
                      <div className="section-toolbar" key={slot}>
                        <b>{c.name}</b>
                        <select
                          aria-label={"Ação " + c.name}
                          value={
                            v && "move" in v
                              ? v.move
                              : v && "switchTo" in v
                                ? "switch:" + v.switchTo
                                : v && "item" in v
                                  ? "item"
                                  : ""
                          }
                          onChange={(e) => {
                            const m = e.target.value;
                            if (!m) choose(slot, null);
                            else if (m === "item") choose(slot, { item: true });
                            else if (m.startsWith("switch:"))
                              choose(slot, { switchTo: Number(m.slice(7)) });
                            else
                              choose(slot, {
                                move: m,
                                target:
                                  moveById[m]?.effect === "heal" &&
                                  v &&
                                  "target" in v &&
                                  v.target === "ally"
                                    ? "ally"
                                    : 0,
                              });
                          }}
                        >
                          <option value="">Automático</option>
                          <option
                            value="item"
                            disabled={b.sides[side].tonics <= 0 || f.hp >= c.hp}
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
                          {b.sides[side].team.map((t, n) =>
                            t.hp > 0 && !b.sides[side].slots.includes(n) ? (
                              <option value={"switch:" + n} key={n}>
                                Trocar por {creatureById[t.id].name}
                              </option>
                            ) : null,
                          )}
                        </select>
                        <select
                          aria-label={"Alvo " + c.name}
                          disabled={
                            !!v &&
                            (!("move" in v) ||
                              isAreaMove(v.move) ||
                              moveById[v.move]?.effect === "guard")
                          }
                          value={v && "target" in v ? v.target : 0}
                          onChange={(e) =>
                            choose(slot, {
                              move:
                                v && "move" in v
                                  ? v.move
                                  : (c.moves.find((m) => f.uses[m] > 0) ?? ""),
                              target:
                                e.target.value === "ally"
                                  ? "ally"
                                  : (Number(e.target.value) as 0 | 1),
                            })
                          }
                        >
                          {v &&
                          "move" in v &&
                          moveById[v.move]?.effect === "heal" ? (
                            <option value={0}>Próprio</option>
                          ) : (
                            names[1 - side].map((id, n) =>
                              id ? (
                                <option value={n} key={n}>
                                  {creatureById[id].name}
                                </option>
                              ) : null,
                            )
                          )}
                          {v &&
                            "move" in v &&
                            moveById[v.move]?.effect === "heal" &&
                            b.sides[side].slots[1 - slot] !== null && (
                              <option value="ally">Aliado</option>
                            )}
                        </select>
                      </div>
                    );
                  })}
                  <button className="primary" onClick={submit}>
                    Confirmar turno
                  </button>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
