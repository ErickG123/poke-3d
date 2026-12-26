import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  creatures,
  creatureById,
  arenas,
  moveById,
  moves,
} from "../../../packages/catalog/src/index";
import type { ArenaId, Creature } from "../../../packages/catalog/src/index";
import {
  createBattle,
  resolve,
  active,
  definition,
  bot,
  legal,
} from "../../../packages/battle-engine/src/index";
import type { Battle, Choice } from "../../../packages/battle-engine/src/index";
import type { Effect } from "../../../packages/effects/src/index";
import { SceneSchema } from "../../../packages/scene-content/src/index";
import type { SceneDefinition } from "../../../packages/scene-content/src/index";
import { supportsXR } from "../../../packages/ar-tracking/src/xr";
import { ArenaScene } from "./scene";
import { Icon } from "./icons";
import { EffectSchema, playSound } from "../../../packages/effects/src/index";
import { TeamLab } from "./TeamLab";
import { CompetitionLab } from "./CompetitionLab";
import { DoublesLab } from "./DoublesLab";
import { StudioLab } from "../../studio/src/StudioLab";
import { ReplayLab } from "./ReplayLab";
import { makeReplay, replayFrames } from "../../../packages/replay/src/index";
import type { Replay } from "../../../packages/replay/src/index";
import { useOnline, OnlineLobby } from "./online";
import { CameraLab } from "./CameraLab";
import { CatalogLab, loadCatalogEntries } from "./CatalogLab";
import { cloud } from "./cloud";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "./style.css";
type Page =
  | "arena"
  | "teams"
  | "catalog"
  | "studio"
  | "camera"
  | "settings"
  | "online"
  | "replays"
  | "explore"
  | "doubles"
  | "competition"
  | "packages";
const nav: { id: Page; label: string; icon: string }[] = [
  { id: "arena", label: "Arena de batalha", icon: "arena" },
  { id: "packages", label: "Pacotes de criaturas", icon: "book" },
  { id: "competition", label: "Competição", icon: "shield" },
  { id: "doubles", label: "Batalha em duplas", icon: "swords" },
  { id: "explore", label: "Exploração", icon: "globe" },
  { id: "replays", label: "Replays", icon: "rotate" },
  { id: "online", label: "Multiplayer", icon: "globe" },
  { id: "teams", label: "Equipes", icon: "team" },
  { id: "catalog", label: "Codex", icon: "book" },
  { id: "studio", label: "Asset Studio", icon: "studio" },
  { id: "camera", label: "Laboratório AR", icon: "camera" },
  { id: "settings", label: "Configurações", icon: "settings" },
];
const elementIcon: Record<string, string> = {
  brasa: "bolt",
  maré: "water",
  flora: "leaf",
  mineral: "gem",
};
const elementColor: Record<string, string> = {
  brasa: "#ff9b6d",
  maré: "#61d7e9",
  flora: "#a6df80",
  mineral: "#bb9cf5",
};
const initialTeams: [string[], string[]] = [
  ["cinder", "bramble", "tidefin"],
  ["geode", "zephyr", "emberling"],
];
function loadTeam() {
  try {
    const t = JSON.parse(localStorage.getItem("rift-team") ?? "null");
    if (
      Array.isArray(t) &&
      t.length > 0 &&
      t.length <= 3 &&
      new Set(t).size === t.length &&
      t.every((id) => typeof id === "string" && creatureById[id])
    )
      return t as string[];
  } catch {
    /* invalid storage */
  }
  return initialTeams[0];
}
function Badge({ element }: { element: string }) {
  return (
    <span
      className="element"
      style={{
        color: elementColor[element],
        background: elementColor[element] + "19",
      }}
    >
      <Icon name={elementIcon[element]} size={14} />
      {element}
    </span>
  );
}
function Portrait({ c }: { c: Creature }) {
  return (
    <div
      className="portrait"
      style={{ "--c": c.color, "--a": c.accent } as React.CSSProperties}
    >
      <div
        className="portrait-sprite"
        role="img"
        aria-label={c.name}
        style={{ backgroundImage: "url(/generated/sprites/" + c.id + ".png)" }}
      />
    </div>
  );
}
function Stage({
  arena,
  left,
  right,
  reduced,
  quality,
  hit,
  effect,
  diorama,
  explore,
  custom,
  effectOverrides,
  onError,
}: {
  diorama?: "village" | "woodland" | "ruins";
  explore?: boolean;
  custom?: SceneDefinition;
  effectOverrides?: Record<string, Effect>;
  arena: ArenaId;
  left: string;
  right: string;
  reduced: boolean;
  quality: "low" | "high";
  hit: number;
  effect?: { id: string; side: number };
  onError: (s: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null),
    scene = useRef<ArenaScene | null>(null);
  const [xr, setXr] = useState(false);
  useEffect(() => {
    void supportsXR().then(setXr);
  }, []);
  useEffect(() => {
    if (!ref.current) return;
    try {
      scene.current = new ArenaScene(ref.current, {
        arena,
        left,
        right,
        reduced,
        quality,
        diorama,
        explore,
        custom,
        effectOverrides,
      });
    } catch {
      onError("WebGL indisponível. A batalha continua pelo painel de ações.");
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [
    arena,
    left,
    right,
    reduced,
    quality,
    onError,
    diorama,
    explore,
    custom,
    effectOverrides,
  ]);
  useEffect(() => {
    if (hit && effect) scene.current?.hit(effect.id, effect.side);
  }, [hit, effect?.id, effect?.side]);
  return (
    <>
      <div className="canvas-host" ref={ref} />
      {xr && (
        <button
          className="xr-button"
          onClick={() =>
            void scene.current
              ?.startXR()
              .catch(() => onError("Sessão WebXR indisponível ou recusada."))
          }
        >
          AR móvel
        </button>
      )}
      <button
        className="stage-tool"
        title="Restaurar câmera"
        onClick={() => scene.current?.reset()}
      >
        <Icon name="rotate" size={17} />
      </button>
    </>
  );
}
function App() {
  useEffect(() => {
    void fetch("/api/catalogs")
      .then((r) => (r.ok ? r.json() : []))
      .then(loadCatalogEntries)
      .catch(() => {
        /* O catálogo original funciona offline. */
      });
  }, []);
  const [page, setPage] = useState<Page>("arena"),
    [arena, setArena] = useState<ArenaId>("forest"),
    [team, setTeam] = useState<string[]>(loadTeam),
    [battle, setBattle] = useState<Battle>(() =>
      createBattle([loadTeam(), initialTeams[1]], Date.now()),
    ),
    [mode, setMode] = useState<"bot" | "local" | "online">("bot"),
    [pending, setPending] = useState<Choice | null>(null),
    [pass, setPass] = useState(false),
    [hit, setHit] = useState(0),
    [reduced, setReduced] = useState(false),
    [quality, setQuality] = useState<"low" | "high">("high"),
    [error, setError] = useState(""),
    [setup, setSetup] = useState(false),
    [switching, setSwitching] = useState(false),
    [sound, setSound] = useState(false),
    [history, setHistory] = useState(false);
  const [records, setRecords] = useState<Replay[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("rift-replays") ?? "[]");
    } catch {
      return [];
    }
  });
  const recording = useRef<{
    seed: number;
    teams: [string[], string[]];
    choices: [Choice, Choice][];
  }>({ seed: battle.seed, teams: [loadTeam(), initialTeams[1]], choices: [] });
  const [effectOverrides, setEffectOverrides] = useState<
    Record<string, Effect>
  >({});
  useEffect(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem("rift-effects") ?? "{}",
      ) as Record<string, unknown>;
      const result: Record<string, Effect> = {};
      for (const [id, value] of Object.entries(raw)) {
        const p = EffectSchema.safeParse(value);
        if (p.success && p.data.id === id && moves.some((m) => m.id === id))
          result[id] = p.data;
      }
      setEffectOverrides(result);
    } catch {
      /* Invalid local presets. */
    }
  }, [page]);
  const [savedScene, setSavedScene] = useState<SceneDefinition | null>(() => {
    try {
      return SceneSchema.parse(
        JSON.parse(localStorage.getItem("rift-scene") ?? "null"),
      );
    } catch {
      return null;
    }
  });
  const [useCustom, setUseCustom] = useState(false),
    [draftCustom, setDraftCustom] = useState(false),
    [draftMode, setDraftMode] = useState<"bot" | "local">("bot"),
    [draftArena, setDraftArena] = useState<ArenaId>("forest");
  const [diorama, setDiorama] = useState<"village" | "woodland" | "ruins">(
    "village",
  );
  const [view, setView] = useState<"3d" | "marker" | "manual">("3d");
  const [query, setQuery] = useState(""),
    [selected, setSelected] = useState("cinder");
  const online = useOnline((s) => {
    if (s.battle) {
      setBattle(s.battle);
      setArena(s.arena);
      setMode("online");
      setUseCustom(false);
      setPage("arena");
    }
  });
  const b = battle,
    side =
      mode === "online" && online.snapshot?.side === 1
        ? 1
        : mode === "local" && pass
          ? 1
          : 0,
    me = active(b, side),
    foe = active(b, 1 - side),
    mc = definition(me),
    fc = definition(foe);
  const errorHandler = React.useCallback((s: string) => setError(s), []);
  function newBattle(
    nextMode: "bot" | "local" = mode === "local" ? "local" : "bot",
  ) {
    if (online.snapshot) online.leave();
    const fresh = createBattle([team, initialTeams[1]], Date.now());
    recording.current = {
      seed: fresh.seed,
      teams: [team, initialTeams[1]],
      choices: [],
    };
    setBattle(fresh);
    setPending(null);
    setPass(false);
    setSwitching(false);
    setSetup(false);
    setError("");
    setMode(nextMode);
    setPage("arena");
  }
  function play(choice: Choice) {
    if (!legal(b, side, choice)) {
      setError("Ação indisponível neste turno.");
      return;
    }
    setError("");
    setSwitching(false);
    if (mode === "online") {
      if (online.snapshot?.side === -1 || online.snapshot?.submitted) return;
      online.choice(b.turn, choice);
      return;
    }
    if (mode === "local" && !pass) {
      setPending(choice);
      setPass(true);
      return;
    }
    const choices: [Choice, Choice] =
      mode === "bot" ? [choice, bot(b, 1)] : [pending!, choice];
    try {
      const next = resolve(b, choices);
      setBattle(next);
      recording.current.choices.push(choices);
      if (next.phase === "finished") {
        const rec = makeReplay(
          recording.current.seed,
          arena,
          recording.current.teams,
          recording.current.choices,
          next,
        );
        setRecords((old) => {
          const list = [rec, ...old].slice(0, 10);
          try {
            localStorage.setItem("rift-replays", JSON.stringify(list));
          } catch {
            /* storage full */
          }
          return list;
        });
      }
      setHit((n) => n + 1);
      setPass(false);
      setPending(null);
      if (sound && choice.kind === "attack") {
        try {
          playSound(choice.move);
        } catch {
          /* Audio unavailable. */
        }
      }
    } catch {
      setError("Não foi possível resolver o turno.");
    }
  }

  const last = b.events
    .slice(-2)
    .map((e) =>
      e.kind === "damage" ? `${e.detail} −${e.amount} HP` : e.detail,
    )
    .join(" · ");
  const titles: Record<Page, string> = {
    arena: "Arena de batalha",
    packages: "Pacotes de criaturas",
    teams: "Suas equipes",
    catalog: "Codex de criaturas",
    studio: "Asset Studio",
    camera: "Laboratório AR",
    settings: "Configurações",
    online: "Multiplayer",
    replays: "Replays",
    explore: "Exploração",
    doubles: "Batalha em duplas",
    competition: "Competição",
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="arena" size={29} />
          </div>
          <div>
            <strong>ARENA RIFT</strong>
            <small>XR · CREATURES</small>
          </div>
        </div>
        <div className="nav-caption">ESPAÇO DE JOGO</div>
        <nav>
          {nav
            .filter((n) => !cloud || n.id !== "studio")
            .map((n, i) => (
              <React.Fragment key={n.id}>
                {i === 7 && (
                  <div className="nav-caption secondary">FERRAMENTAS</div>
                )}
                <button
                  aria-label={n.label}
                  className={"nav-item " + (page === n.id ? "selected" : "")}
                  onClick={() => {
                    setPage(n.id);
                    setError("");
                  }}
                >
                  <Icon name={n.icon} />
                  <span>{n.label}</span>
                  {page === n.id && <i />}
                </button>
              </React.Fragment>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-dot" />{" "}
          {cloud ? "Ambiente web" : "Ambiente local"} <span>v0.1</span>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <Icon name="chevron" size={14} /> <b>{titles[page]}</b>
          </div>
          <div className="session">
            <span className="status-dot" />{" "}
            {cloud ? "Sessão web" : "Sessão local"}{" "}
            <div className="avatar">AR</div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="eyeline" /> ARENA RIFT XR
              </div>
              <h1>{titles[page]}</h1>
              <p>
                {page === "arena"
                  ? "Batalhas táticas em um mundo de criaturas originais."
                  : page === "teams"
                    ? "Escolha até três criaturas para sua formação."
                    : page === "catalog"
                      ? "Explore os habitantes do Rift e suas habilidades."
                      : page === "studio"
                        ? "Inspecione a origem e a cobertura do conteúdo."
                        : page === "competition"
                          ? "Torneios locais e ranking de partidas online."
                          : page === "doubles"
                            ? "Controle dois combatentes por equipe."
                            : page === "explore"
                              ? "Observe criaturas em ambientes do Rift."
                              : page === "replays"
                                ? "Reproduza partidas concluídas e importe registros."
                                : page === "online"
                                  ? "Crie uma sala privada ou entre com um código."
                                  : page === "camera"
                                    ? "Experimente a câmera com processamento local."
                                    : "Ajuste a experiência nesta sessão."}
              </p>
            </div>
            {page === "arena" && (
              <button
                className="outline"
                onClick={() => {
                  setDraftMode(mode === "local" ? "local" : "bot");
                  setDraftArena(arena);
                  setDraftCustom(useCustom);
                  try {
                    setSavedScene(
                      SceneSchema.parse(
                        JSON.parse(
                          localStorage.getItem("rift-scene") ?? "null",
                        ),
                      ),
                    );
                  } catch {
                    setSavedScene(null);
                  }
                  setSetup(true);
                }}
              >
                <Icon name="settings" size={17} /> Configurar partida
              </button>
            )}
          </div>
          {page === "arena" && (
            <>
              <div className="view-switch" aria-label="Visualização da arena">
                {(["3d", "marker", "manual"] as const).map((v) => (
                  <button
                    key={v}
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                  >
                    {v === "3d"
                      ? "Arena 3D"
                      : v === "marker"
                        ? "AR marcador"
                        : "Câmera manual"}
                  </button>
                ))}
              </div>
              {view === "3d" ? (
                <section className="stage">
                  <div className="stage-backdrop" />
                  <div className="stage-top">
                    <div className="stage-tag">
                      <span className="live-dot" /> ARENA ATIVA
                    </div>
                    <span className="stage-location">
                      <Icon name="leaf" size={15} />{" "}
                      {arenas.find((a) => a.id === arena)?.name}
                    </span>
                  </div>
                  <Stage
                    arena={arena}
                    left={b.sides[0].team[b.sides[0].active].id}
                    right={b.sides[1].team[b.sides[1].active].id}
                    reduced={reduced}
                    quality={quality}
                    hit={hit}
                    effectOverrides={effectOverrides}
                    custom={useCustom ? (savedScene ?? undefined) : undefined}
                    effect={(() => {
                      const e = [...b.events]
                        .reverse()
                        .find((e) => e.kind === "attack");
                      const move = moves.find((m) => m.name === e?.detail);
                      return move && e
                        ? { id: move.id, side: e.side }
                        : undefined;
                    })()}
                    onError={errorHandler}
                  />
                  <div className="stage-bottom">
                    <span>
                      <Icon name="rotate" size={14} /> Arraste para orbitar ·
                      Role para zoom
                    </span>
                    <span>VISÃO 3D</span>
                  </div>
                </section>
              ) : (
                <CameraLab
                  key={view}
                  arena={arena}
                  left={b.sides[0].team[b.sides[0].active].id}
                  right={b.sides[1].team[b.sides[1].active].id}
                  reduced={reduced}
                  quality={quality}
                  initialMode={view}
                  attack={(() => {
                    const event = [...b.events]
                      .reverse()
                      .find((e) => e.kind === "attack");
                    const move = moves.find((m) => m.name === event?.detail);
                    return event && move
                      ? { id: move.id, side: event.side, sequence: hit }
                      : undefined;
                  })()}
                  effectOverrides={effectOverrides}
                  custom={useCustom ? (savedScene ?? undefined) : undefined}
                  compact
                />
              )}
              <div className="battle-hud">
                <div className="fighter">
                  <Portrait c={mc} />
                  <div className="fighter-info">
                    <div className="fighter-label">SEU COMBATENTE</div>
                    <strong>{mc.name}</strong>
                    <div className="hp-track">
                      <i style={{ width: (me.hp / mc.hp) * 100 + "%" }} />
                    </div>
                    <small>
                      {me.hp} / {mc.hp} HP{" "}
                      {me.status &&
                        "· " + (me.status === "scorch" ? "Queimadura" : "Frio")}
                    </small>
                  </div>
                </div>
                <div
                  className="turn"
                  title={"Clima · " + b.weather + " / Terreno · " + b.terrain}
                >
                  <Icon name="swords" size={20} />
                  <b>Turno {b.turn}</b>
                </div>
                <div className="fighter enemy">
                  <Portrait c={fc} />
                  <div className="fighter-info">
                    <div className="fighter-label">OPONENTE</div>
                    <strong>{fc.name}</strong>
                    <div className="hp-track">
                      <i style={{ width: (foe.hp / fc.hp) * 100 + "%" }} />
                    </div>
                    <small>
                      {foe.hp} / {fc.hp} HP{" "}
                      {foe.status &&
                        "· " +
                          (foe.status === "scorch" ? "Queimadura" : "Frio")}
                    </small>
                  </div>
                </div>
              </div>
              <p className="battle-conditions">
                Clima ·{" "}
                {b.weather === "heat"
                  ? "Calor"
                  : b.weather === "mist"
                    ? "Névoa"
                    : "Claro"}
                {" · "}Terreno ·{" "}
                {b.terrain === "grove"
                  ? "Bosque"
                  : b.terrain === "stone"
                    ? "Pedra"
                    : "Plano"}
              </p>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <section className="action-panel">
                <div className="panel-head">
                  <div>
                    <div className="eyebrow">COMBATE</div>
                    <h2>
                      {b.phase === "finished"
                        ? "Partida encerrada"
                        : pass
                          ? "Vez do segundo jogador"
                          : "Escolha uma ação"}
                    </h2>
                  </div>
                  {mode === "online" && (
                    <button
                      className="text-button"
                      onClick={() => {
                        online.leave();
                        setMode("bot");
                        setPage("online");
                      }}
                    >
                      Sair da sala
                    </button>
                  )}
                  <button
                    className="text-button"
                    onClick={() => setHistory(!history)}
                  >
                    {history ? "Ocultar histórico" : "Histórico"}{" "}
                    <Icon name="down" size={15} />
                  </button>
                </div>
                {history && (
                  <div className="log">
                    {b.events.length
                      ? b.events.slice(-30).map((e) => (
                          <div key={e.seq}>
                            T{e.turn} · {e.detail}{" "}
                            {e.amount ? e.amount + " HP" : ""}
                          </div>
                        ))
                      : "Nenhuma ação registrada."}
                  </div>
                )}
                {b.phase === "finished" ? (
                  <div className="finish">
                    <b>
                      {b.winner === -1
                        ? "Empate"
                        : mode === "online" && online.snapshot?.side === -1
                          ? "Partida encerrada"
                          : b.winner === (mode === "online" ? side : 0)
                            ? "Vitória!"
                            : "Derrota"}
                    </b>
                    {mode === "online" && (
                      <button
                        className="outline"
                        onClick={() => void online.send({ type: "replay" })}
                      >
                        Exportar replay
                      </button>
                    )}
                    <button className="primary" onClick={() => newBattle()}>
                      Revanche
                    </button>
                  </div>
                ) : pass && !pending ? (
                  <p>Escolha uma ação.</p>
                ) : (
                  <>
                    {pass && (
                      <p className="hint">
                        A primeira escolha está oculta. Passe o controle ao
                        segundo jogador.
                      </p>
                    )}
                    {mode === "online" && online.snapshot?.side === -1 ? (
                      <p>Modo espectador · somente leitura</p>
                    ) : mode === "online" && online.snapshot?.submitted ? (
                      <p>Aguardando o outro jogador.</p>
                    ) : (
                      <>
                        <div className="moves">
                          {mc.moves.map((id) => {
                            const m = moveById[id];
                            return (
                              <button
                                key={id}
                                className="move"
                                disabled={
                                  !b.sides[side].team[b.sides[side].active]
                                    .uses[id]
                                }
                                onClick={() =>
                                  play({ kind: "attack", move: id })
                                }
                                style={
                                  { "--accent": m.color } as React.CSSProperties
                                }
                              >
                                <span className="move-icon">
                                  <Icon
                                    name={elementIcon[m.element]}
                                    size={23}
                                  />
                                </span>
                                <strong>{m.name}</strong>
                                <small>
                                  {m.effect === "damage"
                                    ? "Poder " + m.power
                                    : m.effect === "heal"
                                      ? "Cura"
                                      : "Defesa"}{" "}
                                  · {me.uses[id]} usos
                                </small>
                              </button>
                            );
                          })}
                        </div>
                        <div className="action-foot">
                          <button
                            className="text-button"
                            onClick={() => setSwitching(!switching)}
                          >
                            <Icon name="rotate" size={16} /> Trocar criatura
                          </button>
                          <button
                            className="text-button"
                            disabled={!legal(b, side, { kind: "item" })}
                            onClick={() => play({ kind: "item" })}
                          >
                            Tônico · {b.sides[side].tonics}
                          </button>
                          {Object.values(me.uses).every((v) => v === 0) && (
                            <button onClick={() => play({ kind: "struggle" })}>
                              Investida
                            </button>
                          )}
                          <button
                            className="text-button"
                            onClick={() => {
                              if (confirm("Desistir desta partida?"))
                                play({ kind: "surrender" });
                            }}
                          >
                            Desistir
                          </button>
                          <span>
                            {last ||
                              "Selecione um movimento para resolver o turno."}
                          </span>
                        </div>
                        {switching && (
                          <div className="switch-list">
                            {b.sides[side].team.map((f, i) => (
                              <button
                                key={f.id}
                                disabled={
                                  !legal(b, side, { kind: "switch", index: i })
                                }
                                onClick={() =>
                                  play({ kind: "switch", index: i })
                                }
                              >
                                {definition(f).name} · {f.hp} HP
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            </>
          )}
          {page === "competition" && (
            <CompetitionLab
              onPlay={(code, token) => {
                online.leave();
                void online.send({ type: "resume", code, token });
              }}
            />
          )}
          {page === "doubles" && <DoublesLab />}
          {page === "packages" && (
            <CatalogLab original={() => setPage("arena")} />
          )}
          {page === "explore" && (
            <section className="studio-panel">
              <label>
                Ambiente{" "}
                <select
                  value={diorama}
                  onChange={(e) => setDiorama(e.target.value as typeof diorama)}
                >
                  <option value="village">Vila das Brisas</option>
                  <option value="woodland">Bosque das Trilhas</option>
                  <option value="ruins">Ruínas Minerais</option>
                </select>
              </label>
              <div className="mini-stage">
                <Stage
                  arena="forest"
                  diorama={diorama}
                  explore
                  left={selected}
                  right="zephyr"
                  reduced={reduced}
                  quality={quality}
                  hit={0}
                  onError={errorHandler}
                />
              </div>
              <label>
                Criatura{" "}
                <select
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {creatures.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <p>{creatureById[selected].description}</p>
            </section>
          )}
          {page === "replays" && (
            <ReplayLab
              records={records.filter((r) => {
                try {
                  replayFrames(r);
                  return true;
                } catch {
                  return false;
                }
              })}
              render={(frame, sceneArena) => (
                <div className="mini-stage">
                  <Stage
                    arena={sceneArena}
                    left={active(frame, 0).id}
                    right={active(frame, 1).id}
                    reduced={reduced}
                    quality={quality}
                    hit={0}
                    onError={errorHandler}
                  />
                </div>
              )}
            />
          )}
          {page === "online" && (
            <OnlineLobby online={online} team={team} arena={arena} />
          )}
          {page === "teams" && (
            <TeamLab
              team={team}
              change={(ids) => {
                setTeam(ids);
                localStorage.setItem("rift-team", JSON.stringify(ids));
              }}
              start={() => newBattle()}
              portrait={(id) => <Portrait c={creatureById[id]} />}
            />
          )}
          {page === "catalog" && (
            <>
              <input
                className="search"
                placeholder="Buscar criatura"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="cards">
                {creatures
                  .filter((c) =>
                    c.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((c) => (
                    <article className="content-card" key={c.id}>
                      <Portrait c={c} />
                      <Badge element={c.element} />
                      <h2>{c.name}</h2>
                      <p>{c.description}</p>
                      <small>
                        HP {c.hp} · ATQ {c.attack} · DEF {c.defense} · VEL{" "}
                        {c.speed}
                      </small>
                      <ul>
                        {c.moves.map((m) => (
                          <li key={m}>{moveById[m].name}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
              </div>
            </>
          )}
          {page === "studio" && (
            <>
              <button className="outline" onClick={() => setPage("packages")}>
                Gerenciar pacotes
              </button>
              <StudioLab />
            </>
          )}
          {page === "camera" && (
            <CameraLab
              arena={arena}
              left={mc.id}
              right={fc.id}
              reduced={reduced}
              quality={quality}
            />
          )}
          {page === "settings" && (
            <div className="settings-panel">
              <label>
                <input
                  type="checkbox"
                  checked={reduced}
                  onChange={(e) => setReduced(e.target.checked)}
                />{" "}
                Reduzir movimento
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={sound}
                  onChange={(e) => setSound(e.target.checked)}
                />{" "}
                Efeitos sonoros
              </label>
              <label>
                Qualidade gráfica{" "}
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as "low" | "high")}
                >
                  <option value="low">Baixa</option>
                  <option value="high">Alta</option>
                </select>
              </label>
            </div>
          )}
        </div>
      </main>
      {setup && (
        <div className="modal-back">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Configurar partida"
          >
            <h2>Configurar partida</h2>
            <label>
              Modo
              <select
                value={draftMode}
                onChange={(e) =>
                  setDraftMode(e.target.value as "bot" | "local")
                }
              >
                <option value="bot">Contra bot</option>
                <option value="local">Dois jogadores locais</option>
              </select>
            </label>
            <label>
              Arena
              <select
                aria-label="Arena"
                value={draftArena}
                disabled={draftCustom}
                onChange={(e) => setDraftArena(e.target.value as ArenaId)}
              >
                {arenas.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            {savedScene && (
              <label>
                <input
                  type="checkbox"
                  checked={draftCustom}
                  onChange={(e) => setDraftCustom(e.target.checked)}
                />{" "}
                Usar {savedScene.name}
              </label>
            )}
            <div className="modal-actions">
              <button className="outline" onClick={() => setSetup(false)}>
                Cancelar
              </button>
              <button
                className="primary"
                onClick={() => {
                  setUseCustom(draftCustom);
                  setArena(
                    draftCustom && savedScene ? savedScene.base : draftArena,
                  );
                  newBattle(draftMode);
                }}
              >
                Nova partida
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
