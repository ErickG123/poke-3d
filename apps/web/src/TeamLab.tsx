import { useState } from "react";
import { z } from "zod";
import {
  creatures,
  creatureById,
  moveById,
  elements,
  OriginalCatalog,
} from "../../../packages/catalog/src/index";
import { cloud } from "./cloud";
import { CloudTeams } from "./CloudTeams";
const TeamSchema = z
  .array(z.string())
  .min(1)
  .max(3)
  .refine(
    (ids) =>
      new Set(ids).size === ids.length && ids.every((id) => !!creatureById[id]),
  );
const Presets = z
  .array(z.object({ name: z.string().min(1).max(60), ids: TeamSchema }))
  .max(30);
export function TeamLab({
  team,
  change,
  start,
  portrait,
}: {
  team: string[];
  change: (ids: string[]) => void;
  start: () => void;
  portrait: (id: string) => React.ReactNode;
}) {
  const [query, setQuery] = useState(""),
    [element, setElement] = useState("all"),
    [name, setName] = useState("Formação"),
    [message, setMessage] = useState("");
  const [presets, setPresets] = useState(() => {
    try {
      return Presets.parse(
        JSON.parse(localStorage.getItem("rift-presets") ?? "[]"),
      );
    } catch {
      return [];
    }
  });
  function save(list: typeof presets) {
    setPresets(list);
    try {
      localStorage.setItem("rift-presets", JSON.stringify(list));
    } catch {
      setMessage("Armazenamento local indisponível.");
    }
  }
  function add(id: string) {
    if (team.includes(id)) {
      if (team.length > 1) change(team.filter((x) => x !== id));
    } else if (team.length < 3) change([...team, id]);
  }
  function exportTeam() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, ids: team })], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rift-team.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function importTeam(file: File) {
    try {
      if (file.size > 10000) throw Error();
      const data = z
        .object({ version: z.literal(1), ids: TeamSchema })
        .parse(JSON.parse(await file.text()));
      change(data.ids);
      setMessage("Equipe importada.");
    } catch {
      setMessage("Arquivo de equipe inválido.");
    }
  }
  return (
    <>
      {cloud && (
        <CloudTeams catalog={OriginalCatalog} team={team} load={change} />
      )}
      <div className="section-toolbar">
        <b>Formação · {team.length}/3</b>
        <button className="primary" onClick={start}>
          Iniciar partida
        </button>
      </div>
      <section className="studio-panel">
        <div className="section-toolbar">
          <label>
            Nome{" "}
            <input
              className="search"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button
            className="outline"
            disabled={!name.trim() || presets.length >= 30}
            onClick={() =>
              save([...presets, { name: name.trim(), ids: [...team] }])
            }
          >
            Salvar formação
          </button>
        </div>
        {presets.map((p, i) => (
          <div className="section-toolbar" key={i}>
            <span>{p.name}</span>
            <div>
              <button className="text-button" onClick={() => change(p.ids)}>
                Carregar
              </button>
              <button
                className="text-button"
                onClick={() =>
                  save(
                    [
                      ...presets,
                      { name: p.name + " cópia", ids: [...p.ids] },
                    ].slice(0, 30),
                  )
                }
              >
                Duplicar
              </button>
              <button
                className="text-button"
                onClick={() => {
                  if (confirm("Remover esta formação salva?"))
                    save(presets.filter((_, j) => i !== j));
                }}
              >
                Remover
              </button>
            </div>
          </div>
        ))}
        <div className="action-foot">
          <button className="outline" onClick={exportTeam}>
            Exportar JSON
          </button>
          <label>
            Importar{" "}
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importTeam(f);
              }}
            />
          </label>
        </div>
        {message && <p role="status">{message}</p>}
      </section>
      <div className="section-toolbar">
        <input
          className="search"
          placeholder="Buscar criatura"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Filtrar tipo"
          value={element}
          onChange={(e) => setElement(e.target.value)}
        >
          <option value="all">Todos os tipos</option>
          {elements.map((e) => (
            <option key={e}>{e}</option>
          ))}
        </select>
      </div>
      <div className="cards">
        {creatures
          .filter(
            (c) =>
              c.name.toLowerCase().includes(query.toLowerCase()) &&
              (element === "all" || c.element === element),
          )
          .map((c) => (
            <article className="content-card" key={c.id}>
              {portrait(c.id)}
              <h2>{c.name}</h2>
              <p>{c.description}</p>
              <small>
                HP {c.hp} · ATQ {c.attack} · DEF {c.defense} · VEL {c.speed}
              </small>
              <ul>
                {c.moves.map((m) => (
                  <li key={m}>{moveById[m].name}</li>
                ))}
              </ul>
              <button
                className="outline"
                disabled={
                  team.includes(c.id) ? team.length === 1 : team.length === 3
                }
                onClick={() => add(c.id)}
              >
                {team.includes(c.id) ? "Remover da equipe" : "Adicionar"}
              </button>
            </article>
          ))}
      </div>
    </>
  );
}
