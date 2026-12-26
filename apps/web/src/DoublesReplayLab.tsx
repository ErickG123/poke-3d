import { useEffect, useMemo, useRef, useState } from "react";
import { ArenaScene } from "../../../packages/renderer/src/index";
import { creatureById } from "../../../packages/catalog/src/index";
import {
  DoublesReplaySchema,
  doublesReplayFrames,
} from "../../../packages/replay/src/index";
import type { DoublesReplay } from "../../../packages/replay/src/index";
import { CameraLab } from "./CameraLab";

export function DoublesReplayLab() {
  const [records] = useState<DoublesReplay[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("rift-doubles-replays") ?? "[]",
      );
      return Array.isArray(saved)
        ? saved.flatMap((r) => {
            try {
              return [DoublesReplaySchema.parse(r)];
            } catch {
              return [];
            }
          })
        : [];
    } catch {
      return [];
    }
  });
  const [selected, setSelected] = useState<DoublesReplay | null>(null);
  const [step, setStep] = useState(0);
  const [view, setView] = useState<"3d" | "marker">("3d");
  const [error, setError] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const frames = useMemo(() => {
    if (!selected) return [];
    try {
      return doublesReplayFrames(selected);
    } catch {
      return [];
    }
  }, [selected]);
  const frame = frames[step];
  useEffect(() => {
    if (view !== "3d" || !host.current || !frame || !selected) return;
    const ids = frame.sides.map((s) =>
      s.slots.map((i) => (i === null ? "" : s.team[i].id)),
    );
    let scene: ArenaScene;
    try {
      scene = new ArenaScene(host.current, {
        arena: selected.arena,
        left: ids[0][0],
        right: ids[1][0],
        extra: [ids[0][1], ids[1][1]],
        quality: "low",
        reduced: false,
      });
    } catch {
      setError("WebGL indisponível para reprodução.");
      return;
    }
    return () => scene.dispose();
  }, [frame, selected, view]);
  function open(input: unknown) {
    try {
      const r = DoublesReplaySchema.parse(input);
      doublesReplayFrames(r);
      setSelected(r);
      setStep(0);
      setError("");
    } catch {
      setError("Replay de duplas inválido ou incompatível.");
    }
  }
  async function load(file: File) {
    try {
      if (file.size > 2_000_000) throw Error();
      open(JSON.parse(await file.text()));
    } catch {
      setError("Arquivo inválido ou grande demais.");
    }
  }
  function download(r: DoublesReplay) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(r)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "rift-duplas-replay.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="studio-panel">
      <h2>Replays de duplas</h2>
      <label>
        Importar replay de duplas
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void load(file);
          }}
        />
      </label>
      {records.map((r, i) => (
        <div className="section-toolbar" key={i}>
          <span>
            Duplas {i + 1} · {r.choices.length} turnos
          </span>
          <button className="outline" onClick={() => open(r)}>
            Abrir duplas
          </button>
          <button className="outline" onClick={() => download(r)}>
            Exportar duplas
          </button>
        </div>
      ))}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {frame && selected && (
        <>
          <h3>Duplas · turno {frame.turn}</h3>
          <div className="view-switch">
            <button aria-pressed={view === "3d"} onClick={() => setView("3d")}>
              3D duplas
            </button>
            <button
              aria-pressed={view === "marker"}
              onClick={() => setView("marker")}
            >
              AR duplas
            </button>
          </div>
          {view === "3d" ? (
            <div className="mini-stage" ref={host} />
          ) : (
            <CameraLab
              arena={selected.arena}
              left={frame.sides[0].team[frame.sides[0].slots[0] ?? 0].id}
              right={frame.sides[1].team[frame.sides[1].slots[0] ?? 0].id}
              extra={[
                frame.sides[0].slots[1] === null
                  ? ""
                  : frame.sides[0].team[frame.sides[0].slots[1]!].id,
                frame.sides[1].slots[1] === null
                  ? ""
                  : frame.sides[1].team[frame.sides[1].slots[1]!].id,
              ]}
              reduced={false}
              quality="low"
              compact
            />
          )}
          <div className="cards">
            {frame.sides.map((s, i) => (
              <article className="content-card" key={i}>
                <h3>Lado {i + 1}</h3>
                {s.team.map((f) => (
                  <p key={f.id}>
                    {creatureById[f.id].name} · {f.hp} HP
                  </p>
                ))}
              </article>
            ))}
          </div>
          <input
            type="range"
            aria-label="Posição do replay de duplas"
            min={0}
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
              Anterior duplas
            </button>
            <button
              className="outline"
              disabled={step === frames.length - 1}
              onClick={() => setStep(step + 1)}
            >
              Próximo duplas
            </button>
          </div>
        </>
      )}
    </section>
  );
}
