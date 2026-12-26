import type { ReactNode } from "react";
import { DoublesReplayLab } from "./DoublesReplayLab";
import type { Battle } from "../../../packages/battle-engine/src/index";
import { useMemo, useState } from "react";
import { ReplaySchema, replayFrames } from "../../../packages/replay/src/index";
import type { Replay } from "../../../packages/replay/src/index";
import { active, definition } from "../../../packages/battle-engine/src/index";
export function ReplayLab({
  records,
  render,
}: {
  records: Replay[];
  render: (frame: Battle, arena: Replay["arena"]) => ReactNode;
}) {
  const [selected, setSelected] = useState<Replay | null>(null),
    [step, setStep] = useState(0),
    [error, setError] = useState("");
  const frames = useMemo(() => {
    if (!selected) return [];
    try {
      return replayFrames(selected);
    } catch {
      return [];
    }
  }, [selected]);
  function open(r: Replay) {
    try {
      replayFrames(r);
      setSelected(r);
      setStep(0);
      setError("");
    } catch {
      setError("Replay inválido ou incompatível.");
    }
  }
  function exportReplay(r: Replay) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(r)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "arena-rift-replay.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function load(file: File) {
    try {
      if (file.size > 2_000_000) throw Error();
      open(ReplaySchema.parse(JSON.parse(await file.text())));
    } catch {
      setError("Arquivo inválido ou grande demais.");
    }
  }
  const frame = frames[step];
  return (
    <section className="studio-panel">
      <label>
        Importar replay{" "}
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void load(f);
          }}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!records.length && <p>Partidas locais concluídas aparecem aqui.</p>}
      {records.map((r, i) => (
        <div className="section-toolbar" key={i}>
          <span>
            Partida {i + 1} · {r.choices.length} turnos
          </span>
          <div>
            <button className="outline" onClick={() => open(r)}>
              Abrir
            </button>{" "}
            <button className="outline" onClick={() => exportReplay(r)}>
              Exportar
            </button>
          </div>
        </div>
      ))}
      {frame && selected && (
        <>
          <h2>Reprodução · turno {frame.turn}</h2>
          {render(frame, selected.arena)}
          <p>
            {definition(active(frame, 0)).name} ×{" "}
            {definition(active(frame, 1)).name}
          </p>
          <input
            aria-label="Posição do replay"
            type="range"
            min="0"
            max={frames.length - 1}
            value={step}
            onChange={(e) => setStep(Number(e.target.value))}
          />
          <div className="modal-actions">
            <button
              className="outline"
              disabled={!step}
              onClick={() => setStep(step - 1)}
            >
              Anterior
            </button>
            <button
              className="outline"
              disabled={step === frames.length - 1}
              onClick={() => setStep(step + 1)}
            >
              Próximo
            </button>
          </div>
        </>
      )}
      <DoublesReplayLab />
    </section>
  );
}
