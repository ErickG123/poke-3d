import { useEffect, useRef, useState } from "react";
import {
  arenas,
  catalogCreatures,
  catalogKey,
  creatureById,
  moveById,
  OriginalCatalog,
  registerCatalog,
  spriteUrl,
  validateTeamBundle,
} from "../../../packages/catalog/src/index";
import type {
  ArenaId,
  InstalledCatalog,
} from "../../../packages/catalog/src/index";
import {
  active,
  bot,
  createBattle,
  resolve,
} from "../../../packages/battle-engine/src/index";
import type { Battle, Choice } from "../../../packages/battle-engine/src/index";
import { makeReplay } from "../../../packages/replay/src/index";
import { ArenaScene } from "./scene";
import { CameraLab } from "./CameraLab";
import { CatalogOnline } from "./CatalogOnline";
import { CatalogExplore } from "./CatalogExplore";
import { CatalogJobsLab } from "./CatalogJobsLab";
import { cloud } from "./cloud";
import { CloudTeams } from "./CloudTeams";

export function loadCatalogEntries(data: InstalledCatalog[]) {
  return data.map((entry) => ({
    ...registerCatalog(
      entry,
      (cloud ? "/catalog-assets/" : "/api/catalog-assets/") +
        entry.ref.id +
        "/" +
        entry.ref.version,
    ),
    active: entry.active !== false,
  }));
}
export function CatalogLab({ original }: { original: () => void }) {
  const [entries, setEntries] = useState<InstalledCatalog[]>([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [teams, setTeams] = useState<[string[], string[]]>([[], []]);
  const [mode, setMode] = useState<"bot" | "local" | "online">("bot");
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [explore, setExplore] = useState(false);
  const [arena, setArena] = useState<ArenaId>("forest");
  const [battle, setBattle] = useState<Battle | null>(null);
  const [pending, setPending] = useState<Choice | null>(null);
  const [ar, setAr] = useState(false);
  const [attack, setAttack] = useState<{
    id: string;
    side: number;
    sequence: number;
  }>();
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<ArenaScene | null>(null);
  const recording = useRef<{
    seed: number;
    teams: [string[], string[]];
    choices: [Choice, Choice][];
  } | null>(null);
  const entry = entries.find((e) => catalogKey(e.ref) === selected);
  const creatures = entry ? catalogCreatures(entry.ref) : [];
  async function refresh() {
    try {
      const response = await fetch("/api/catalogs");
      if (!response.ok) throw Error("Servidor indisponível");
      setEntries(loadCatalogEntries(await response.json()));
      setError("");
    } catch {
      setError("Servidor local indisponível. Execute npm run dev:full.");
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    if (!stage.current || !battle || ar) return;
    const left = active(battle, 0).id,
      right = active(battle, 1).id;
    try {
      scene.current = new ArenaScene(stage.current, {
        arena,
        left,
        right,
        quality: "low",
        reduced: false,
      });
    } catch {
      setError("WebGL indisponível.");
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [
    battle?.sides[0].team[battle.sides[0].active].id,
    battle?.sides[1].team[battle.sides[1].active].id,
    !!battle,
    ar,
    arena,
  ]);
  function select(key: string) {
    if (!key) {
      original();
      return;
    }
    const next = entries.find((e) => catalogKey(e.ref) === key);
    if (!next) return;
    setSelected(key);
    setAttack(undefined);
    setBattle(null);
    setPending(null);
    setAr(false);
    setOnlineOpen(false);
    setExplore(false);
    try {
      const saved = JSON.parse(
        localStorage.getItem("rift-teams-" + next.ref.hash) ?? "null",
      );
      const ids = new Set(catalogCreatures(next.ref).map((c) => c.id));
      if (
        Array.isArray(saved) &&
        saved.length === 2 &&
        saved.every(
          (t) =>
            Array.isArray(t) &&
            t.length > 0 &&
            t.length <= 3 &&
            new Set(t).size === t.length &&
            t.every((id) => ids.has(id)),
        )
      ) {
        setTeams(saved as [string[], string[]]);
        return;
      }
    } catch {
      /* Dados locais inválidos. */
    }
    setTeams([[], []]);
  }
  function toggle(side: 0 | 1, id: string) {
    const next = structuredClone(teams);
    if (next[side].includes(id))
      next[side] = next[side].filter((x) => x !== id);
    else if (next[side].length < 3) next[side].push(id);
    setTeams(next);
  }
  function reorder(side: 0 | 1, index: number, delta: number) {
    const next = structuredClone(teams);
    const target = index + delta;
    if (target < 0 || target >= next[side].length) return;
    [next[side][index], next[side][target]] = [
      next[side][target],
      next[side][index],
    ];
    setTeams(next);
  }
  function exportTeams() {
    if (!entry) return;
    const data = validateTeamBundle(
      { format: "rift-teams-1", catalog: entry.ref, teams },
      entry.ref,
    );
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rift-equipes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function start() {
    try {
      const seed = Date.now() >>> 0;
      const next = createBattle(teams, seed);
      recording.current = { seed, teams: structuredClone(teams), choices: [] };
      localStorage.setItem(
        "rift-teams-" + entry!.ref.hash,
        JSON.stringify(teams),
      );
      setBattle(next);
      setAttack(undefined);
      setPending(null);
      setError("");
      setAr(false);
    } catch {
      setError("Escolha equipes válidas do mesmo catálogo.");
    }
  }
  function act(choice: Choice) {
    if (!battle || !recording.current) return;
    if (mode === "local" && !pending) {
      setPending(choice);
      return;
    }
    try {
      const pair: [Choice, Choice] = [
        pending ?? choice,
        mode === "bot" ? bot(battle, 1) : choice,
      ];
      const next = resolve(battle, pair);
      recording.current.choices.push(pair);
      setBattle(next);
      setPending(null);
      setError("");
      const event = next.events
        .slice(battle.events.length)
        .find((e) => e.kind === "attack");
      if (event) {
        const choice = pair[event.side];
        const id = choice.kind === "attack" ? choice.move : "spark";
        setAttack({ id, side: event.side, sequence: next.events.length });
        scene.current?.hit(id, event.side);
      }
    } catch {
      setError("Ação inválida.");
    }
  }
  function exportReplay() {
    if (!battle || !recording.current) return;
    const r = recording.current;
    const data = makeReplay(r.seed, arena, r.teams, r.choices, battle);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rift-catalogo-replay.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const side = pending ? 1 : 0;
  const fighter = battle ? active(battle, side) : null;
  return (
    <section className="studio-panel catalog-lab">
      <label>
        Experiência{" "}
        <select
          aria-label="Experiência"
          value={selected}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">Criaturas originais</option>
          {entries.map((e) => (
            <option
              key={catalogKey(e.ref)}
              value={catalogKey(e.ref)}
              disabled={e.active === false}
            >
              {e.manifest.name} · {e.ref.version}
              {e.active === false ? " · desativado" : ""}
            </option>
          ))}
        </select>
      </label>
      {!entries.length && (
        <p>
          Nenhum pacote adicional disponível. O modo original continua
          acessível.
        </p>
      )}
      {!entry && (
        <button className="primary" onClick={original}>
          Abrir arena original
        </button>
      )}
      {!cloud && (
        <>
          <button
            className="outline"
            onClick={async () => {
              try {
                const r = await fetch("/api/catalog-install", {
                  method: "POST",
                });
                const body = await r.json();
                if (!r.ok) throw Error(body.error);
                await refresh();
              } catch (e) {
                setError(
                  "Instalação falhou. Confira data/catalog-inbox. " + String(e),
                );
              }
            }}
          >
            Instalar pasta de entrada
          </button>
          <details>
            <summary>Gerenciar versões instaladas</summary>
            {entries.map((e) => (
              <p key={catalogKey(e.ref)}>
                {e.manifest.name} · {e.ref.version} ·{" "}
                {e.active === false ? "desativado" : "validado"}{" "}
                <button
                  className="outline"
                  onClick={async () => {
                    const action = e.active === false ? "enable" : "disable";
                    const r = await fetch(
                      "/api/catalog-state/" +
                        e.ref.id +
                        "/" +
                        e.ref.version +
                        "/" +
                        action,
                      { method: "POST" },
                    );
                    if (!r.ok) {
                      setError("Não foi possível alterar o estado.");
                      return;
                    }
                    if (selected === catalogKey(e.ref)) {
                      setSelected("");
                      setBattle(null);
                      setOnlineOpen(false);
                      setExplore(false);
                    }
                    await refresh();
                  }}
                >
                  {e.active === false ? "Ativar" : "Desativar"}
                </button>
              </p>
            ))}
            <small>
              Versões desativadas permanecem disponíveis para replays e sessões
              existentes.
            </small>
          </details>
        </>
      )}
      {error && <p className="error">{error}</p>}
      {entry && (
        <>
          <p>
            {entry.manifest.author} · {entry.manifest.authorization} ·{" "}
            {entry.manifest.distribution}
          </p>
          <p>
            {creatures.length} criaturas · {entry.manifest.moves.length}{" "}
            movimentos
          </p>
          {explore ? (
            <>
              <CatalogExplore catalog={entry.ref} />
              <button onClick={() => setExplore(false)}>
                Voltar às equipes
              </button>
            </>
          ) : onlineOpen ? (
            <>
              <CatalogOnline
                team={teams[0]}
                arena={arena}
                catalog={entry.ref}
              />
              <button onClick={() => setOnlineOpen(false)}>
                Voltar às equipes
              </button>
            </>
          ) : !battle ? (
            <>
              <label>
                Formato{" "}
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as typeof mode)}
                >
                  <option value="bot">Contra bot</option>
                  <option value="local">Pass-and-play</option>
                  <option value="online">Online</option>
                </select>
              </label>
              <label>
                Arena{" "}
                <select
                  value={arena}
                  onChange={(e) => setArena(e.target.value as ArenaId)}
                >
                  {arenas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              {(mode === "online" ? ([0] as const) : ([0, 1] as const)).map(
                (s) => (
                  <fieldset key={s}>
                    <legend>
                      Equipe {s + 1} · {teams[s].length}/3
                    </legend>
                    <div className="cards">
                      {creatures.map((c) => (
                        <label className="content-card" key={c.id}>
                          <span
                            aria-hidden="true"
                            style={{
                              display: "block",
                              width: 64,
                              height: 64,
                              backgroundImage: "url(" + spriteUrl(c.id) + ")",
                              backgroundSize: "2400% 700%",
                              imageRendering: "pixelated",
                            }}
                          />
                          <input
                            type="checkbox"
                            checked={teams[s].includes(c.id)}
                            disabled={
                              !teams[s].includes(c.id) && teams[s].length >= 3
                            }
                            onChange={() => toggle(s, c.id)}
                          />
                          {c.name} · {c.hp} HP · {c.element}
                        </label>
                      ))}
                    </div>
                    <ol>
                      {teams[s].map((id, index) => (
                        <li key={id}>
                          {creatureById[id].name}
                          <button
                            aria-label={
                              "Mover " + creatureById[id].name + " para cima"
                            }
                            disabled={!index}
                            onClick={() => reorder(s, index, -1)}
                          >
                            ↑
                          </button>
                          <button
                            aria-label={
                              "Mover " + creatureById[id].name + " para baixo"
                            }
                            disabled={index === teams[s].length - 1}
                            onClick={() => reorder(s, index, 1)}
                          >
                            ↓
                          </button>
                        </li>
                      ))}
                    </ol>
                  </fieldset>
                ),
              )}
              <button disabled={!teams[0].length} onClick={exportTeams}>
                Exportar equipes
              </button>
              <label>
                Importar equipes
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      if (file.size > 16384) throw Error("Arquivo grande");
                      const data = validateTeamBundle(
                        JSON.parse(await file.text()),
                        entry.ref,
                      );
                      setTeams(data.teams);
                      setError("");
                    } catch {
                      setError("Equipes inválidas ou de outro catálogo.");
                    }
                  }}
                />
              </label>
              {cloud && (
                <CloudTeams
                  catalog={entry.ref}
                  team={teams[0]}
                  load={(ids) => setTeams((old) => [ids, old[1]])}
                />
              )}
              <button
                className="primary"
                disabled={
                  !teams[0].length || (mode !== "online" && !teams[1].length)
                }
                onClick={() =>
                  mode === "online" ? setOnlineOpen(true) : start()
                }
              >
                {mode === "online"
                  ? "Abrir multiplayer do pacote"
                  : "Iniciar batalha do pacote"}
              </button>
              <button className="outline" onClick={() => setExplore(true)}>
                Explorar dioramas
              </button>
            </>
          ) : (
            <>
              <div className="view-switch">
                <button onClick={() => setAr(false)} aria-pressed={!ar}>
                  Arena 3D
                </button>
                <button onClick={() => setAr(true)} aria-pressed={ar}>
                  AR marcador
                </button>
              </div>
              {ar ? (
                <CameraLab
                  arena={arena}
                  left={active(battle, 0).id}
                  right={active(battle, 1).id}
                  reduced={false}
                  quality="low"
                  attack={attack}
                  compact
                />
              ) : (
                <div className="mini-stage" ref={stage} />
              )}
              <p>
                Turno {battle.turn} ·{" "}
                {battle.sides
                  .map(
                    (s) =>
                      creatureById[s.team[s.active].id].name +
                      " " +
                      s.team[s.active].hp +
                      " HP",
                  )
                  .join(" / ")}
              </p>
              {battle.phase === "choosing" && fighter ? (
                <>
                  <h2>
                    {mode === "local" ? "Jogador " + (side + 1) + " · " : ""}
                    {creatureById[fighter.id].name}
                  </h2>
                  {creatureById[fighter.id].moves.map((m) => (
                    <button
                      className="outline"
                      key={m}
                      disabled={!fighter.uses[m]}
                      onClick={() => act({ kind: "attack", move: m })}
                    >
                      {moveById[m].name} · {fighter.uses[m]}
                    </button>
                  ))}
                  {!Object.values(fighter.uses).some((n) => n > 0) && (
                    <button onClick={() => act({ kind: "struggle" })}>
                      Investida
                    </button>
                  )}
                  {battle.sides[side].team.map(
                    (f, i) =>
                      i !== battle.sides[side].active &&
                      f.hp > 0 && (
                        <button
                          key={f.id}
                          onClick={() => act({ kind: "switch", index: i })}
                        >
                          Trocar por {creatureById[f.id].name}
                        </button>
                      ),
                  )}
                  <button
                    disabled={
                      !battle.sides[side].tonics ||
                      fighter.hp >= creatureById[fighter.id].hp
                    }
                    onClick={() => act({ kind: "item" })}
                  >
                    Tônico
                  </button>
                  <button onClick={() => act({ kind: "surrender" })}>
                    Desistir
                  </button>
                </>
              ) : (
                <>
                  <h2>
                    Partida encerrada ·{" "}
                    {battle.winner === -1
                      ? "Empate"
                      : "Jogador " + ((battle.winner ?? 0) + 1)}
                  </h2>
                  <button onClick={exportReplay}>Exportar replay</button>
                </>
              )}
              <button
                onClick={() => {
                  setBattle(null);
                  setPending(null);
                }}
              >
                Voltar às equipes
              </button>
              <div className="log">
                {battle.events.slice(-8).map((e) => (
                  <div key={e.seq}>
                    {e.detail}
                    {e.amount ? " · " + e.amount : ""}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <small>
        Catálogo padrão disponível em todas as sessões ·{" "}
        {OriginalCatalog.version}
      </small>
      {!cloud && <CatalogJobsLab onInstalled={refresh} />}
    </section>
  );
}
