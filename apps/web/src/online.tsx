import { useCallback, useEffect, useRef, useState } from "react";
import type { Battle, Choice } from "../../../packages/battle-engine/src/index";
import type { ArenaId } from "../../../packages/catalog/src/index";
import { cloud } from "./cloud";
import { useCloudOnline } from "./cloud-online";
export interface RemoteSnapshot {
  type: "snapshot";
  code: string;
  arena: ArenaId;
  side: number;
  battle: Battle | null;
  ready: boolean;
  submitted: boolean;
}
export function useOnline(onSnapshot: (s: RemoteSnapshot) => void) {
  const local = useLocalOnline(onSnapshot);
  const remote = useCloudOnline(onSnapshot, cloud);
  return cloud ? remote : local;
}
function useLocalOnline(onSnapshot: (s: RemoteSnapshot) => void) {
  const ws = useRef<WebSocket | null>(null),
    queued = useRef<object[]>([]),
    session = useRef<{ code: string; token: string } | null>(null),
    retry = useRef<ReturnType<typeof setTimeout> | null>(null),
    closed = useRef(false);
  const callback = useRef(onSnapshot);
  callback.current = onSnapshot;
  const [status, setStatus] = useState("Desconectado"),
    [snapshot, setSnapshot] = useState<RemoteSnapshot | null>(null),
    [error, setError] = useState("");
  const connect = useCallback(() => {
    if (ws.current && ws.current.readyState <= WebSocket.OPEN) return;
    closed.current = false;
    const socket = new WebSocket(
      (location.protocol === "https:" ? "wss:" : "ws:") +
        "//" +
        location.host +
        "/socket",
    );
    ws.current = socket;
    setStatus("Conectando");
    socket.onopen = () => {
      setStatus("Conectado");
      if (session.current)
        socket.send(
          JSON.stringify({
            version: 1,
            id: crypto.randomUUID(),
            type: "resume",
            ...session.current,
          }),
        );
      for (const m of queued.current) socket.send(JSON.stringify(m));
      queued.current = [];
    };
    socket.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === "session")
        session.current = { code: m.code, token: m.token };
      if (m.type === "snapshot") {
        setSnapshot(m);
        callback.current(m);
      }
      if (m.type === "error") setError(m.message);
      if (m.type === "replay") {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(m.record)], { type: "application/json" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "rift-online-replay.json";
        a.click();
        URL.revokeObjectURL(url);
      }
      if (m.type === "left") {
        setSnapshot(null);
        session.current = null;
      }
    };
    socket.onclose = () => {
      setStatus("Desconectado");
      if (!closed.current && session.current)
        retry.current = setTimeout(connect, 1500);
    };
    socket.onerror = () => {
      setError("Servidor indisponível. Inicie com npm run dev:full.");
    };
  }, []);
  useEffect(
    () => () => {
      closed.current = true;
      if (retry.current) clearTimeout(retry.current);
      ws.current?.close();
    },
    [],
  );
  async function send(m: object) {
    setError("");
    let profile: string | undefined;
    const type = (m as { type?: string }).type;
    if (type === "create" || type === "join") {
      try {
        profile = localStorage.getItem("rift-profile") ?? undefined;
        if (!profile) {
          const r = await fetch("/api/profile", { method: "POST" });
          if (!r.ok) throw Error();
          const data = await r.json();
          profile = data.token;
          localStorage.setItem("rift-profile", profile!);
        }
      } catch {
        setError(
          "Não foi possível criar o perfil local. Verifique o servidor.",
        );
        return;
      }
    }
    const msg = { version: 1, id: crypto.randomUUID(), ...m, profile };
    if (ws.current?.readyState === WebSocket.OPEN)
      ws.current.send(JSON.stringify(msg));
    else {
      queued.current.push(msg);
      connect();
    }
  }
  function leave() {
    closed.current = true;
    if (retry.current) clearTimeout(retry.current);
    session.current = null;
    queued.current = [];
    if (ws.current?.readyState === WebSocket.OPEN)
      ws.current.send(
        JSON.stringify({ version: 1, id: crypto.randomUUID(), type: "leave" }),
      );
    ws.current?.close();
    ws.current = null;
    setSnapshot(null);
    setStatus("Desconectado");
    setError("");
  }
  return {
    status,
    snapshot,
    error,
    send,
    leave,
    choice: (turn: number, choice: Choice) =>
      send({ type: "choice", turn, choice }),
  };
}
export function OnlineLobby({
  online,
  team,
  arena,
}: {
  online: ReturnType<typeof useOnline>;
  team: string[];
  arena: ArenaId;
}) {
  const [code, setCode] = useState("");
  return (
    <section className="studio-panel">
      <div className="section-toolbar">
        <b>Servidor · {online.status}</b>
        {online.snapshot && (
          <button className="outline" onClick={online.leave}>
            Sair da sala
          </button>
        )}
      </div>
      {online.error && (
        <p className="error" role="alert">
          {online.error}
        </p>
      )}
      {online.snapshot ? (
        <>
          <h2>Sala {online.snapshot.code}</h2>
          <p>
            {online.snapshot.ready
              ? "Partida conectada."
              : "Aguardando outro jogador."}
          </p>
        </>
      ) : (
        <>
          <button
            className="primary"
            onClick={() => online.send({ type: "create", team, arena })}
          >
            Criar sala privada
          </button>
          <label>
            Código da sala{" "}
            <input
              className="search"
              value={code}
              maxLength={6}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <div className="modal-actions">
            <button
              className="outline"
              disabled={code.length !== 6}
              onClick={() => online.send({ type: "watch", code })}
            >
              Assistir
            </button>
            <button
              className="primary"
              disabled={code.length !== 6}
              onClick={() => online.send({ type: "join", code, team })}
            >
              Entrar na sala
            </button>
          </div>
        </>
      )}
    </section>
  );
}
