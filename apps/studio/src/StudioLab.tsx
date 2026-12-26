import { EffectEditor } from "./EffectEditor";
import { SceneEditor } from "./SceneEditor";
import { useEffect, useRef, useState } from "react";
import { ArenaScene } from "../../../packages/renderer/src/index";
import { creatures, arenas } from "../../../packages/catalog/src/index";
import type { ArenaId } from "../../../packages/catalog/src/index";
import {
  createBattle,
  resolve,
  bot,
} from "../../../packages/battle-engine/src/index";
type Asset = {
  assetId: string;
  sha256: string;
  bytes: number;
  meshes: number;
  materials: number;
  tool: string;
  license: string;
};
type Frame = {
  action: string;
  direction: number;
  frame: number;
  x: number;
  y: number;
  duration: number;
};
type Meta = { width: number; height: number; frames: Frame[] };
const actions = ["idle", "walk", "attack", "cast", "hit", "faint", "win"];
export function StudioLab() {
  const [tab, setTab] = useState<
    | "assets"
    | "sprites"
    | "arenas"
    | "effects"
    | "battle"
    | "performance"
    | "editor"
  >("assets");
  const [id, setId] = useState("cinder"),
    [arena, setArena] = useState<ArenaId>("forest");
  const [action, setAction] = useState("idle"),
    [direction, setDirection] = useState(0),
    [frame, setFrame] = useState(0);
  const [assets, setAssets] = useState<Asset[]>([]),
    [meta, setMeta] = useState<Meta | null>(null),
    [message, setMessage] = useState(""),
    [fps, setFps] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    host = useRef<HTMLDivElement>(null),
    scene = useRef<ArenaScene | null>(null);
  useEffect(() => {
    fetch("/generated/manifest.json")
      .then((r) => r.json())
      .then(setAssets)
      .catch(() => setMessage("Manifesto indisponível."));
  }, []);
  useEffect(() => {
    if (tab !== "sprites") return;
    let canceled = false;
    setMeta(null);
    fetch("/generated/sprites/" + id + ".json")
      .then((r) => r.json())
      .then((m) => {
        if (!canceled) setMeta(m);
      })
      .catch(() => setMessage("Metadados indisponíveis."));
    return () => {
      canceled = true;
    };
  }, [tab, id]);
  useEffect(() => {
    if (tab !== "sprites" || !meta || !canvas.current) return;
    const f = meta.frames.find(
      (f) =>
        f.action === action && f.direction === direction && f.frame === frame,
    );
    if (!f) return;
    const image = new Image();
    let canceled = false;
    image.onload = () => {
      if (canceled || !canvas.current) return;
      const ctx = canvas.current.getContext("2d")!;
      ctx.clearRect(0, 0, 384, 384);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, f.x, f.y, meta.width, meta.height, 0, 0, 384, 384);
    };
    image.src = "/generated/sprites/" + id + ".png";
    return () => {
      canceled = true;
    };
  }, [tab, meta, id, action, direction, frame]);
  useEffect(() => {
    if (!host.current || !["arenas", "performance"].includes(tab)) return;
    try {
      scene.current = new ArenaScene(host.current, {
        arena,
        left: id,
        right: "geode",
        quality: "high",
        reduced: false,
      });
    } catch {
      setMessage("WebGL indisponível.");
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [tab, id, arena]);
  function simulate() {
    let wins = 0,
      turns = 0;
    for (let seed = 0; seed < 100; seed++) {
      let b = createBattle(
          [
            ["cinder", "bramble", "tidefin"],
            ["geode", "zephyr", "emberling"],
          ],
          seed,
        ),
        n = 0;
      while (b.phase === "choosing" && n++ < 500)
        b = resolve(b, [bot(b, 0), bot(b, 1)]);
      if (b.winner === 0) wins++;
      turns += n;
    }
    setMessage(
      "100 partidas · lado 1: " +
        wins +
        " vitórias · média " +
        (turns / 100).toFixed(1) +
        " turnos",
    );
  }
  async function validate() {
    setMessage("Validando arquivos…");
    try {
      for (const a of assets) {
        const name = a.assetId.split(":").at(-1);
        const r = await fetch("/generated/" + name + ".glb");
        const bytes = await r.arrayBuffer();
        const magic = new TextDecoder().decode(bytes.slice(0, 4));
        if (!r.ok || magic !== "glTF" || bytes.byteLength !== a.bytes)
          throw Error();
        const hash = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        )
          .map((v) => v.toString(16).padStart(2, "0"))
          .join("");
        if (hash !== a.sha256) throw Error();
      }
      setMessage(assets.length + " arquivos GLB validados por hash.");
    } catch {
      setMessage("Falha na validação dos arquivos.");
    }
  }
  function measure() {
    let n = 0;
    const start = performance.now();
    const tick = (now: number) => {
      n++;
      if (now - start >= 1500) {
        setFps(Math.round((n * 1000) / (now - start)));
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  return (
    <section className="studio-panel">
      <div className="view-switch">
        {(
          [
            "assets",
            "sprites",
            "arenas",
            "effects",
            "battle",
            "performance",
            "editor",
          ] as const
        ).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              setMessage("");
            }}
          >
            {
              {
                assets: "Registro",
                sprites: "Sprite Lab",
                arenas: "Arena Lab",
                effects: "FX Lab",
                battle: "Battle Lab",
                performance: "Performance",
                editor: "Editor",
              }[t]
            }
          </button>
        ))}
      </div>
      {tab === "effects" && <EffectEditor />}
      {tab === "editor" && <SceneEditor />}
      {tab === "assets" && (
        <>
          <h2>Registro de assets</h2>
          <button
            className="outline"
            disabled={!assets.length}
            onClick={() => void validate()}
          >
            Validar hashes
          </button>
          {assets.map((a) => (
            <div className="section-toolbar" key={a.assetId}>
              <b>{a.assetId}</b>
              <span>
                {a.meshes} malhas · {a.materials} materiais ·{" "}
                {Math.ceil(a.bytes / 1024)} KB · {a.tool}
              </span>
            </div>
          ))}
        </>
      )}
      {tab === "sprites" && (
        <>
          <label>
            Criatura{" "}
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {creatures.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ação{" "}
            <select value={action} onChange={(e) => setAction(e.target.value)}>
              {actions.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Direção{" "}
            <input
              type="range"
              min="0"
              max="7"
              value={direction}
              onChange={(e) => setDirection(Number(e.target.value))}
            />{" "}
            {direction}
          </label>
          <label>
            Quadro{" "}
            <input
              type="range"
              min="0"
              max="2"
              value={frame}
              onChange={(e) => setFrame(Number(e.target.value))}
            />{" "}
            {frame}
          </label>
          <canvas
            ref={canvas}
            width="384"
            height="384"
            style={{
              maxWidth: "100%",
              background: "#21343a",
              imageRendering: "pixelated",
            }}
          />
        </>
      )}
      {["arenas", "performance"].includes(tab) && (
        <>
          <label>
            Criatura{" "}
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {creatures.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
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
          <div className="mini-stage" ref={host} />

          {tab === "performance" && (
            <>
              <button className="outline" onClick={measure}>
                Medir FPS por 1,5 s
              </button>
              <p>
                {fps === null
                  ? "Sem medição nesta sessão."
                  : fps + " FPS observados nesta janela."}
              </p>
            </>
          )}
        </>
      )}
      {tab === "battle" && (
        <>
          <h2>Simulação determinística</h2>
          <button className="primary" onClick={simulate}>
            Simular 100 seeds
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
