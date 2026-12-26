import { useEffect, useRef, useState } from "react";
import { ArenaScene } from "../../../packages/renderer/src/index";
import { effects, EffectSchema } from "../../../packages/effects/src/index";
import type { Effect } from "../../../packages/effects/src/index";
import { moves } from "../../../packages/catalog/src/index";
export function EffectEditor() {
  const [id, setId] = useState("spark"),
    [history, setHistory] = useState<Effect[]>([effects.spark]),
    [cursor, setCursor] = useState(0),
    [message, setMessage] = useState("");
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<ArenaScene | null>(null);
  const draft = history[cursor];
  useEffect(() => {
    if (!host.current) return;
    scene.current = new ArenaScene(host.current, {
      arena: "forest",
      left: "cinder",
      right: "geode",
      quality: "high",
      reduced: false,
    });
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  function update(next: Effect) {
    setHistory((h) => [...h.slice(0, cursor + 1), next]);
    setCursor(cursor + 1);
    setMessage("");
  }
  function select(next: string) {
    setId(next);
    let value = effects[next];
    try {
      const saved = JSON.parse(localStorage.getItem("rift-effects") ?? "{}");
      value = EffectSchema.parse(saved[next] ?? value);
    } catch {
      /* default */
    }
    setHistory([value]);
    setCursor(0);
  }
  function save() {
    const parsed = EffectSchema.safeParse(draft);
    if (!parsed.success) return;
    try {
      const all = JSON.parse(localStorage.getItem("rift-effects") ?? "{}");
      all[id] = parsed.data;
      localStorage.setItem("rift-effects", JSON.stringify(all));
      setMessage("Preset salvo para partidas locais.");
    } catch {
      setMessage("Falha ao salvar.");
    }
  }
  function exportFile() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(draft)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rift-effect-" + id + ".json";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function load(f: File) {
    try {
      if (f.size > 10000) throw Error();
      const e = EffectSchema.parse(JSON.parse(await f.text()));
      if (e.id !== id) throw Error();
      update(e);
    } catch {
      setMessage("Preset inválido ou movimento diferente.");
    }
  }
  return (
    <section>
      <h2>Editor de efeitos</h2>
      <label>
        Movimento{" "}
        <select value={id} onChange={(e) => select(e.target.value)}>
          {moves.map((m) => (
            <option value={m.id} key={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <div className="mini-stage" ref={host} />
      <label>
        Cor{" "}
        <input
          type="color"
          value={draft.color}
          onChange={(e) => update({ ...draft, color: e.target.value })}
        />
      </label>
      {(["duration", "arc", "particles", "pitch"] as const).map((k) => (
        <label key={k}>
          {k}{" "}
          <input
            type="range"
            min={
              k === "duration"
                ? 200
                : k === "arc"
                  ? 0
                  : k === "particles"
                    ? 1
                    : 80
            }
            max={
              k === "duration"
                ? 2500
                : k === "arc"
                  ? 2
                  : k === "particles"
                    ? 24
                    : 1200
            }
            step={k === "arc" ? 0.05 : 1}
            value={draft[k]}
            onChange={(e) => update({ ...draft, [k]: Number(e.target.value) })}
          />{" "}
          {draft[k]}
        </label>
      ))}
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
        <button onClick={() => scene.current?.hit(id, 0, draft)}>
          Pré-visualizar
        </button>
      </div>
      <div className="modal-actions">
        <button className="outline" onClick={exportFile}>
          Exportar
        </button>
        <button className="primary" onClick={save}>
          Salvar preset
        </button>
      </div>
      <label>
        Importar{" "}
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void load(f);
          }}
        />
      </label>
      <p role="status">{message}</p>
    </section>
  );
}
