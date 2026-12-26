import { useEffect, useRef, useState } from "react";
import "./ar.css";
import type { Effect } from "../../../packages/effects/src/index";
import type { SceneDefinition } from "../../../packages/scene-content/src/index";
import { ArenaScene } from "./scene";
import type { ArenaId } from "../../../packages/catalog/src/index";
import type { MarkerTracker } from "./tracking";
import { TrackingDiagnostics } from "../../../packages/ar-tracking/src/diagnostics";
export function CameraLab({
  arena,
  left,
  right,
  reduced,
  quality,
  initialMode = "marker",
  compact = false,
  custom,
  effectOverrides,
  extra,
  attack,
}: {
  effectOverrides?: Record<string, Effect>;
  custom?: SceneDefinition;
  initialMode?: "marker" | "manual";
  compact?: boolean;
  arena: ArenaId;
  left: string;
  right: string;
  extra?: [string, string];
  attack?: { id: string; side: number; sequence: number };
  reduced: boolean;
  quality: "low" | "high";
}) {
  const video = useRef<HTMLVideoElement>(null),
    host = useRef<HTMLDivElement>(null),
    stream = useRef<MediaStream | null>(null);
  const activeScene = useRef<ArenaScene | null>(null);
  const [running, setRunning] = useState(false),
    [mode, setMode] = useState<"marker" | "manual">(initialMode),
    [status, setStatus] = useState("Câmera desligada"),
    [scale, setScale] = useState(1);
  const [offset, setOffset] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [mirrored, setMirrored] = useState(false);
  const [savedPlacement] = useState(() => {
    try {
      const value = JSON.parse(
        localStorage.getItem("rift-ar-placement") ?? "{}",
      );
      return {
        support:
          value.support === "vertical"
            ? ("vertical" as const)
            : ("horizontal" as const),
        scale: Number.isFinite(value.scale)
          ? Math.max(0.4, Math.min(1.5, value.scale))
          : 1,
        yaw: Number.isFinite(value.yaw)
          ? Math.max(-180, Math.min(180, value.yaw))
          : 0,
      };
    } catch {
      return { support: "horizontal" as const, scale: 1, yaw: 0 };
    }
  });
  const [support, setSupport] = useState<"horizontal" | "vertical">(
    savedPlacement.support,
  );
  const [placementScale, setPlacementScale] = useState(savedPlacement.scale);
  const [yaw, setYaw] = useState(savedPlacement.yaw);
  const [diagnostic, setDiagnostic] = useState<ReturnType<
    TrackingDiagnostics["report"]
  > | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const diagnostics = useRef(new TrackingDiagnostics());
  const placement = useRef({ scale: 1, yaw: 0, tilt: 0 });
  placement.current = {
    scale: placementScale,
    yaw,
    tilt: support === "vertical" ? -90 : 0,
  };
  const request = useRef(0);
  const cameraSettings = useRef<{
    width?: number;
    height?: number;
    frameRate?: number;
  }>({});
  useEffect(() => {
    try {
      localStorage.setItem(
        "rift-ar-placement",
        JSON.stringify({ support, scale: placementScale, yaw }),
      );
    } catch {
      /* Storage may be disabled. */
    }
  }, [support, placementScale, yaw]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      request.current++;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  function stop() {
    request.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setRunning(false);
    setStatus("Câmera desligada");
  }
  async function start() {
    const currentRequest = ++request.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error("unavailable");
      const s = await navigator.mediaDevices.getUserMedia({
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: "environment" },
        audio: false,
      });
      if (!alive.current || currentRequest !== request.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      const { width, height, frameRate } = s.getVideoTracks()[0].getSettings();
      cameraSettings.current = { width, height, frameRate };
      diagnostics.current = new TrackingDiagnostics();
      setDiagnostic(null);
      void navigator.mediaDevices
        .enumerateDevices()
        .then((all) => {
          if (alive.current)
            setDevices(all.filter((d) => d.kind === "videoinput"));
        })
        .catch(() => {});
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play();
      }
      setRunning(true);
      s.getVideoTracks()[0].onended = () => {
        setRunning(false);
        setStatus("A câmera foi desconectada.");
      };
    } catch (error) {
      if (currentRequest !== request.current || !alive.current) return;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
      const name =
        error && typeof error === "object" && "name" in error
          ? String(error.name)
          : "";
      setStatus(
        name === "NotAllowedError"
          ? "Permissão da câmera negada."
          : name === "NotReadableError"
            ? "Câmera ocupada ou indisponível."
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "Câmera selecionada não encontrada."
              : "Câmera indisponível. Use localhost ou HTTPS e verifique as permissões.",
      );
    }
  }
  function exportReport() {
    const report = {
      version: 1,
      createdAt: new Date().toISOString(),
      source: "diagnóstico local",
      mode,
      camera: cameraSettings.current,
      placement: { support, scale: placementScale, yaw },
      mirrored,
      tracking: diagnostic,
      userChecks: checks,
      physicalValidation:
        "declaração do operador; verificar evidências separadamente",
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "arena-rift-ar-diagnostico.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  useEffect(() => {
    if (!running || !host.current || !video.current) return;
    let scene: ArenaScene;
    try {
      scene = new ArenaScene(host.current, {
        arena,
        left,
        right,
        reduced,
        quality,
        custom,
        effectOverrides,
        extra,
        ar: mode === "marker",
      });
      activeScene.current = scene;
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
      setRunning(false);
      setStatus(
        "WebGL indisponível. Verifique a aceleração gráfica ou volte à arena 3D.",
      );
      return;
    }
    let canceled = false,
      frame = 0,
      tracker: MarkerTracker | null = null,
      last = 0,
      lastReport = 0;
    if (mode === "marker")
      void import("./tracking")
        .then(({ MarkerTracker }) => {
          if (!canceled) tracker = new MarkerTracker();
        })
        .catch(() => setStatus("Falha ao carregar o rastreador."));
    const loop = (time: number) => {
      if (canceled) return;
      if (mode === "manual" && time - last > 1000) {
        last = time;
        setStatus("Composição manual · sem rastreamento");
      } else if (tracker && video.current && time - last > 90) {
        last = time;
        const result = tracker.read(video.current);
        scene.setPose(result.pose, result.aspect, placement.current);
        diagnostics.current.record({
          time,
          status: result.status,
          pose: result.pose,
        });
        if (!compact && time - lastReport > 500) {
          lastReport = time;
          setDiagnostic(diagnostics.current.report());
        }
        setStatus(
          result.status === "tracking"
            ? "Marcador rastreado"
            : result.status === "temporarilyLost"
              ? "Marcador temporariamente perdido"
              : "Procurando marcador 0",
        );
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      canceled = true;
      cancelAnimationFrame(frame);
      activeScene.current = null;
      scene.dispose();
    };
  }, [
    running,
    mode,
    arena,
    left,
    right,
    reduced,
    quality,
    custom,
    effectOverrides,
    compact,
    extra,
  ]);
  useEffect(() => {
    if (attack) activeScene.current?.hit(attack.id, attack.side);
  }, [attack?.sequence]);
  return (
    <section className="studio-panel">
      <div className="section-toolbar">
        <b role="status">{status}</b>
        <button
          className="primary"
          onClick={() => (running ? stop() : void start())}
        >
          {running ? "Parar câmera" : "Ativar câmera"}
        </button>
      </div>
      {!compact && (
        <>
          <label>
            Modo{" "}
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "marker" | "manual")}
            >
              <option value="marker">Marcador AR</option>
              <option value="manual">Composição manual</option>
            </select>
          </label>
          <label>
            Webcam
            <select
              value={deviceId}
              disabled={running}
              onChange={(e) => setDeviceId(e.target.value)}
            >
              <option value="">Padrão do navegador</option>
              {devices
                .filter((d) => !!d.deviceId)
                .map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || "Câmera " + (i + 1)}
                  </option>
                ))}
            </select>
          </label>
          <p>Ative a câmera uma vez para listar os dispositivos disponíveis.</p>
          <label>
            <input
              type="checkbox"
              checked={mirrored}
              onChange={(e) => setMirrored(e.target.checked)}
            />{" "}
            Espelhar visualização
          </label>
          {mode === "marker" && (
            <>
              <label>
                Suporte do marcador
                <select
                  value={support}
                  onChange={(e) => setSupport(e.target.value as typeof support)}
                >
                  <option value="horizontal">Horizontal</option>
                  <option value="vertical">Vertical</option>
                </select>
              </label>
              <label>
                Escala da arena
                <input
                  type="range"
                  min=".4"
                  max="1.5"
                  step=".1"
                  value={placementScale}
                  onChange={(e) => setPlacementScale(Number(e.target.value))}
                />
                {placementScale.toFixed(1)}×
              </label>
              <label>
                Rotação da arena
                <input
                  type="range"
                  min="-180"
                  max="180"
                  step="5"
                  value={yaw}
                  onChange={(e) => setYaw(Number(e.target.value))}
                />
                {yaw}°
              </label>
            </>
          )}
        </>
      )}
      <div
        className="ar-view"
        style={!compact && mirrored ? { transform: "scaleX(-1)" } : undefined}
      >
        <video ref={video} autoPlay muted playsInline />
        {running && (
          <div
            className="ar-overlay"
            style={
              mode === "manual"
                ? {
                    transform:
                      "translateX(" + offset + "%) scale(" + scale + ")",
                  }
                : undefined
            }
          >
            <div className="canvas-host" ref={host} />
          </div>
        )}
      </div>
      {mode === "manual" && (
        <>
          <label>
            Escala{" "}
            <input
              type="range"
              min=".4"
              max="1.4"
              step=".1"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
            />
          </label>
          <label>
            Posição{" "}
            <input
              type="range"
              min="-35"
              max="35"
              value={offset}
              onChange={(e) => setOffset(Number(e.target.value))}
            />
          </label>
        </>
      )}
      <p>
        Os frames são processados localmente. Para rastrear, imprima o marcador
        com o quadrado preto medindo 100 mm e mantenha a borda branca visível. A
        estimativa usa uma distância focal aproximada.
      </p>
      {!compact && (
        <section className="ar-diagnostics">
          <h2>Diagnóstico da webcam</h2>
          <p>
            Confira o enquadramento e a resolução. Execute os passos e marque
            apenas os que verificou fisicamente.
          </p>
          <p>
            Resolução capturada · {cameraSettings.current.width ?? "—"} ×{" "}
            {cameraSettings.current.height ?? "—"} ·{" "}
            {cameraSettings.current.frameRate ?? "—"} FPS da câmera
          </p>
          {diagnostic && mode === "marker" && (
            <dl>
              <dt>Amostragem do detector</dt>
              <dd>{diagnostic.samplingHz?.toFixed(1) ?? "—"} Hz</dd>
              <dt>Rastreamento</dt>
              <dd>
                {diagnostic.trackingRatio === null
                  ? "—"
                  : (diagnostic.trackingRatio * 100).toFixed(1) + "%"}
              </dd>
              <dt>Erro POSIT p95</dt>
              <dd>{diagnostic.positErrorPx?.p95.toFixed(2) ?? "—"} px</dd>
              <dt>Variação de posição p95</dt>
              <dd>
                {diagnostic.translationStepMarkerWidths?.p95.toFixed(3) ?? "—"}{" "}
                larguras do marcador
              </dd>
              <dt>Perdas / recuperações</dt>
              <dd>
                {diagnostic.losses} / {diagnostic.recoveries}
              </dd>
              <dt>Recuperação p95</dt>
              <dd>{diagnostic.recoveryMs?.p95.toFixed(0) ?? "—"} ms</dd>
            </dl>
          )}
          {[
            "Resolução e enquadramento conferidos",
            "Marcador parado e inclinado",
            "Oclusão e recuperação",
            "Retorno ao 3D e à câmera",
            "Batalha completa em AR",
            "Câmera encerrada ao sair",
          ].map((label) => (
            <label key={label}>
              <input
                type="checkbox"
                checked={!!checks[label]}
                onChange={(e) =>
                  setChecks((old) => ({ ...old, [label]: e.target.checked }))
                }
              />{" "}
              {label}
            </label>
          ))}
          <button className="outline" onClick={exportReport}>
            Exportar diagnóstico JSON
          </button>
          <p>
            O relatório contém apenas métricas e marcações do operador. Nenhum
            frame ou identificador de dispositivo é incluído.
          </p>
        </section>
      )}
      <a
        className="outline"
        href="/marker-print.svg"
        target="_blank"
        rel="noreferrer"
      >
        Abrir marcador para impressão
      </a>
    </section>
  );
}
