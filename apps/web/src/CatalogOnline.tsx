import { useEffect, useRef, useState } from "react";
import { active } from "../../../packages/battle-engine/src/index";
import {
  creatureById,
  catalogCreatures,
  moveById,
  sameCatalog,
} from "../../../packages/catalog/src/index";
import type { ArenaId, CatalogRef } from "../../../packages/catalog/src/index";
import type { Choice } from "../../../packages/battle-engine/src/index";
import { useOnline } from "./online";
import { ArenaScene } from "./scene";
import { CameraLab } from "./CameraLab";

export function CatalogOnline({
  team,
  arena,
  catalog,
}: {
  team: string[];
  arena: ArenaId;
  catalog: CatalogRef;
}) {
  const online = useOnline(() => {});
  const [code, setCode] = useState("");
  const [ar, setAr] = useState(false);
  const [sceneError, setSceneError] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<ArenaScene | null>(null);
  const snapshot = online.snapshot,
    b = snapshot?.battle,
    side = snapshot?.side ?? -1;
  const compatible = !b || (!!b.catalog && sameCatalog(b.catalog, catalog));
  const left = b && compatible ? active(b, 0).id : "";
  const right = b && compatible ? active(b, 1).id : "";
  const event =
    b && compatible
      ? [...b.events].reverse().find((e) => e.kind === "attack")
      : undefined;
  const move = event
    ? catalogCreatures(catalog)
        .flatMap((c) => c.moves)
        .find((id) => moveById[id].name === event.detail)
    : undefined;
  useEffect(() => {
    if (!stage.current || !left || !right || ar) return;
    try {
      scene.current = new ArenaScene(stage.current, {
        arena: snapshot!.arena,
        left,
        right,
        quality: "low",
        reduced: false,
      });
      setSceneError(false);
    } catch {
      setSceneError(true);
      return;
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [left, right, ar, snapshot?.arena]);
  useEffect(() => {
    if (move && event) scene.current?.hit(move, event.side);
  }, [event?.seq, move]);
  function choose(choice: Choice) {
    if (b && side >= 0 && compatible) void online.choice(b.turn, choice);
  }
  const fighter = b && side >= 0 && compatible ? active(b, side) : null;
  return (
    <section className="studio-panel">
      <p>Servidor · {online.status}</p>
      {online.error && (
        <p role="alert" className="error">
          {online.error}
        </p>
      )}
      {!snapshot ? (
        <>
          <button
            className="primary"
            onClick={() =>
              void online.send({ type: "create", team, arena, catalog })
            }
          >
            Criar sala do catálogo
          </button>
          <label>
            Código da sala{" "}
            <input
              value={code}
              maxLength={6}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <button
            disabled={code.length !== 6}
            onClick={() =>
              void online.send({ type: "join", code, team, catalog })
            }
          >
            Entrar na sala
          </button>
          <button
            disabled={code.length !== 6}
            onClick={() => void online.send({ type: "watch", code })}
          >
            Assistir
          </button>
        </>
      ) : (
        <>
          <h2>Sala {snapshot.code}</h2>
          <button onClick={online.leave}>Sair da sala</button>
          {!compatible ? (
            <p role="alert">Catálogo da sala incompatível.</p>
          ) : !b ? (
            <p>Aguardando jogador.</p>
          ) : (
            <>
              <div className="view-switch">
                <button onClick={() => setAr(false)}>Arena 3D</button>
                <button onClick={() => setAr(true)}>AR marcador</button>
              </div>
              {ar ? (
                <CameraLab
                  arena={snapshot.arena}
                  left={left}
                  right={right}
                  reduced={false}
                  quality="low"
                  compact
                  attack={
                    move && event
                      ? { id: move, side: event.side, sequence: event.seq }
                      : undefined
                  }
                />
              ) : (
                <div className="mini-stage" ref={stage} />
              )}
              {sceneError && !ar && (
                <p role="alert">
                  WebGL indisponível. Os controles da batalha continuam
                  disponíveis.
                </p>
              )}
              <p>
                Turno {b.turn} ·{" "}
                {b.sides
                  .map(
                    (s) =>
                      creatureById[s.team[s.active].id].name +
                      " " +
                      s.team[s.active].hp +
                      " HP",
                  )
                  .join(" / ")}
              </p>
              {b.phase === "finished" ? (
                <>
                  <h2>Partida encerrada</h2>
                  <button onClick={() => void online.send({ type: "replay" })}>
                    Exportar replay
                  </button>
                </>
              ) : side < 0 ? (
                <p>Modo espectador · somente leitura</p>
              ) : snapshot.submitted ? (
                <p>Aguardando o outro jogador.</p>
              ) : (
                fighter && (
                  <>
                    {creatureById[fighter.id].moves.map((m) => (
                      <button
                        key={m}
                        disabled={!fighter.uses[m]}
                        onClick={() => choose({ kind: "attack", move: m })}
                      >
                        {moveById[m].name} · {fighter.uses[m]}
                      </button>
                    ))}
                    {!Object.values(fighter.uses).some((n) => n > 0) && (
                      <button onClick={() => choose({ kind: "struggle" })}>
                        Investida
                      </button>
                    )}
                    {b.sides[side].team.map(
                      (f, i) =>
                        i !== b.sides[side].active &&
                        f.hp > 0 && (
                          <button
                            key={f.id}
                            onClick={() => choose({ kind: "switch", index: i })}
                          >
                            Trocar por {creatureById[f.id].name}
                          </button>
                        ),
                    )}
                    <button
                      disabled={
                        !b.sides[side].tonics ||
                        fighter.hp >= creatureById[fighter.id].hp
                      }
                      onClick={() => choose({ kind: "item" })}
                    >
                      Tônico
                    </button>
                    <button onClick={() => choose({ kind: "surrender" })}>
                      Desistir
                    </button>
                  </>
                )
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
