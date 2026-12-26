import { useEffect, useRef, useState } from "react";
import { ArenaScene } from "../../../packages/renderer/src/index";
import {
  SceneSchema,
  emptyScene,
} from "../../../packages/scene-content/src/index";
import type {
  SceneDefinition,
  SceneProp,
} from "../../../packages/scene-content/src/index";
export function SceneEditor() {
  const [history, setHistory] = useState<SceneDefinition[]>(() => {
    try {
      return [
        SceneSchema.parse(
          JSON.parse(localStorage.getItem("rift-scene-draft") ?? "null"),
        ),
      ];
    } catch {
      return [emptyScene()];
    }
  });
  const [cursor, setCursor] = useState(0),
    [selected, setSelected] = useState(0),
    [message, setMessage] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const draft = history[cursor],
    valid = SceneSchema.safeParse(draft);
  useEffect(() => {
    if (!host.current) return;
    const scene = new ArenaScene(host.current, {
      arena: draft.base,
      left: "cinder",
      right: "geode",
      quality: "high",
      reduced: true,
      custom: draft,
    });
    return () => scene.dispose();
  }, [draft]);
  function update(next: SceneDefinition) {
    setHistory((old) => [...old.slice(0, cursor + 1), next]);
    setCursor(cursor + 1);
    setMessage("");
  }
  function prop(p: Partial<SceneProp>) {
    update({
      ...draft,
      props: draft.props.map((v, i) => (i === selected ? { ...v, ...p } : v)),
    });
  }
  function add() {
    const id = crypto.randomUUID();
    for (let z = -4; z <= 4; z += 0.5)
      for (let x = -4; x <= 4; x += 0.5) {
        const p: SceneProp = { id, type: "rock", x, z, rotation: 0, scale: 1 };
        const next = { ...draft, props: [...draft.props, p] };
        if (SceneSchema.safeParse(next).success) {
          update(next);
          setSelected(next.props.length - 1);
          return;
        }
      }
    setMessage("Não há espaço livre para outro objeto.");
  }
  function save() {
    if (!valid.success) return;
    try {
      localStorage.setItem("rift-scene-draft", JSON.stringify(valid.data));
      localStorage.setItem("rift-scene", JSON.stringify(valid.data));
      setMessage("Cenário salvo e disponível na configuração local.");
    } catch {
      setMessage("Falha ao salvar.");
    }
  }
  function exportFile() {
    if (!valid.success) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(valid.data, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rift-scene.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function importFile(f: File) {
    try {
      if (f.size > 100000) throw Error();
      update(SceneSchema.parse(JSON.parse(await f.text())));
      setSelected(0);
      setMessage("Cenário importado para edição.");
    } catch {
      setMessage("Cenário inválido.");
    }
  }
  const p = draft.props[selected];
  return (
    <section>
      <h2>Editor de arenas</h2>
      <label>
        Nome{" "}
        <input
          value={draft.name}
          maxLength={60}
          onChange={(e) => update({ ...draft, name: e.target.value })}
        />
      </label>
      <label>
        Base{" "}
        <select
          value={draft.base}
          onChange={(e) =>
            update({
              ...draft,
              base: e.target.value as SceneDefinition["base"],
            })
          }
        >
          {["forest", "crater", "coast", "ice", "stadium"].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </label>
      <div className="mini-stage" ref={host} />
      <div className="view-switch">
        <button disabled={!cursor} onClick={() => setCursor(cursor - 1)}>
          Desfazer
        </button>
        <button
          disabled={cursor === history.length - 1}
          onClick={() => setCursor(cursor + 1)}
        >
          Refazer
        </button>
        <button disabled={draft.props.length >= 24} onClick={add}>
          Adicionar objeto
        </button>
      </div>
      <label>
        Objeto{" "}
        <select
          value={p ? selected : ""}
          onChange={(e) => setSelected(Number(e.target.value))}
        >
          <option value="" disabled>
            Selecione
          </option>
          {draft.props.map((v, i) => (
            <option value={i} key={v.id}>
              {v.type} {i + 1}
            </option>
          ))}
        </select>
      </label>
      {p && (
        <>
          <label>
            Tipo{" "}
            <select
              value={p.type}
              onChange={(e) =>
                prop({ type: e.target.value as SceneProp["type"] })
              }
            >
              {["rock", "crystal", "tree"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {(["x", "z", "rotation", "scale"] as const).map((k) => (
            <label key={k}>
              {k}{" "}
              <input
                type="range"
                min={k === "scale" ? 0.4 : k === "rotation" ? -6.28 : -5}
                max={k === "scale" ? 1.8 : k === "rotation" ? 6.28 : 5}
                step=".05"
                value={p[k]}
                onChange={(e) => prop({ [k]: Number(e.target.value) })}
              />{" "}
              {p[k].toFixed(2)}
            </label>
          ))}
          <button
            className="outline"
            onClick={() =>
              update({
                ...draft,
                props: draft.props.filter((_, i) => i !== selected),
              })
            }
          >
            Remover objeto
          </button>
        </>
      )}
      {!valid.success && (
        <p className="error">{valid.error.issues[0]?.message}</p>
      )}
      <div className="modal-actions">
        <button
          className="outline"
          disabled={!valid.success}
          onClick={exportFile}
        >
          Exportar
        </button>
        <button className="primary" disabled={!valid.success} onClick={save}>
          Salvar cenário
        </button>
      </div>
      <label>
        Importar{" "}
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
          }}
        />
      </label>
      <p role="status">{message}</p>
    </section>
  );
}
