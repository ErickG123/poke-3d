import { useCallback, useEffect, useRef, useState } from "react";
import type { Choice } from "../../../packages/battle-engine/src/index";
import type { RemoteSnapshot } from "./online";

type Snapshot = RemoteSnapshot & { revision: number };
type Session = { code: string; token: string };
const sessionKey = "rift-cloud-room";
export async function cloudRequest(
  path: string,
  token?: string,
  data?: object,
) {
  const r = await fetch(path, {
    method: data ? "POST" : "GET",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  const value = await r.json();
  if (!r.ok)
    throw Object.assign(Error(value.error ?? "Falha online"), {
      status: r.status,
    });
  return value;
}
export async function cloudProfile() {
  let token = localStorage.getItem("rift-cloud-profile");
  const legacy = localStorage.getItem("rift-profile");
  if (!token && legacy) {
    try {
      await cloudRequest("/api/teams", legacy);
      token = legacy;
      localStorage.setItem("rift-cloud-profile", token);
    } catch (e) {
      if ((e as { status?: number }).status !== 401) throw e;
    }
  }
  if (!token) {
    token = (await cloudRequest("/api/profile", undefined, {})).token as string;
    localStorage.setItem("rift-cloud-profile", token);
  }
  return token;
}
const request = cloudRequest;
const profile = cloudProfile;
export function useCloudOnline(
  onSnapshot: (s: RemoteSnapshot) => void,
  enabled: boolean,
) {
  const callback = useRef(onSnapshot);
  callback.current = onSnapshot;
  const session = useRef<Session | null>(null);
  const latest = useRef<Snapshot | null>(null);
  const [snapshot, setSnapshot] = useState<RemoteSnapshot | null>(null);
  const [status, setStatus] = useState("Desconectado");
  const [error, setError] = useState("");
  const [subscription, setSubscription] = useState("");
  const accept = useCallback((s: Snapshot) => {
    if (
      !session.current ||
      session.current.code !== s.code ||
      (latest.current && s.revision < latest.current.revision)
    )
      return;
    if (
      latest.current?.revision === s.revision &&
      latest.current.submitted &&
      !s.submitted
    )
      return;
    latest.current = s;
    setSnapshot(s);
    callback.current(s);
  }, []);
  const sync = useCallback(async () => {
    const current = session.current;
    if (!current) return;
    const data = await request(
      "/api/online?code=" +
        current.code +
        "&after=" +
        (latest.current?.revision ?? 0),
      current.token,
    );
    if (session.current !== current) return;
    if (
      !latest.current ||
      data.snapshot.revision !== latest.current.revision ||
      data.snapshot.submitted !== latest.current.submitted
    )
      accept(data.snapshot);
    setStatus("Conectado");
  }, [accept]);
  useEffect(() => {
    if (!enabled) return;
    try {
      const saved = JSON.parse(
        sessionStorage.getItem(sessionKey) ?? "null",
      ) as Session | null;
      if (
        saved &&
        /^\d{6}$/.test(saved.code) &&
        /^[a-f0-9]{64}$/.test(saved.token)
      ) {
        session.current = saved;
        setSubscription(saved.code);
        void sync().catch(() => setStatus("Reconectando"));
      }
    } catch {
      sessionStorage.removeItem(sessionKey);
    }
  }, [enabled, sync]);
  useEffect(() => {
    if (!enabled || !subscription) return;
    let stopped = false,
      timer: ReturnType<typeof setTimeout> | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let delay = 1500;
    const poll = async () => {
      try {
        await sync();
      } catch {
        if (!stopped) setStatus("Reconectando");
      }
      if (!stopped) timer = setTimeout(poll, document.hidden ? 20000 : 6000);
    };
    const visible = () => {
      if (!document.hidden) void sync().catch(() => {});
    };
    timer = setTimeout(poll, 6000);
    document.addEventListener("visibilitychange", visible);
    let ws: WebSocket | undefined;
    const connect = () => {
      if (stopped) return;
      if (document.hidden) {
        reconnect = setTimeout(connect, 20000);
        return;
      }
      try {
        ws = new WebSocket(
          (location.protocol === "https:" ? "wss://" : "ws://") +
            location.host +
            "/api/socket",
        );
        ws.onopen = () => {
          delay = 1500;
          if (session.current)
            ws?.send(
              JSON.stringify({
                ...session.current,
                after: latest.current?.revision ?? 0,
              }),
            );
        };
        ws.onmessage = (e) => {
          try {
            const m = JSON.parse(e.data);
            if (m.type === "update") accept(m.snapshot);
          } catch {
            /* HTTP resync */
          }
        };
        ws.onclose = () => {
          if (!stopped) {
            reconnect = setTimeout(connect, delay);
            delay = Math.min(30000, delay * 2);
          }
        };
        ws.onerror = () => {}; // Polling remains available when upgrades are blocked.
      } catch {
        if (!stopped) reconnect = setTimeout(connect, 30000);
      }
    };
    connect();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      if (reconnect) clearTimeout(reconnect);
      document.removeEventListener("visibilitychange", visible);
      ws?.close();
    };
  }, [enabled, subscription, sync, accept]);
  async function send(message: object) {
    setError("");
    const m = message as {
      type: string;
      code?: string;
      turn?: number;
      choice?: Choice;
    };
    try {
      if (m.type === "replay" && session.current) {
        const record = await request(
          "/api/replay?code=" + session.current.code,
          session.current.token,
        );
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(record)], { type: "application/json" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "rift-online-replay.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      if (m.type === "watch") {
        const token = await profile();
        session.current = { code: m.code!, token };
        const data = await request("/api/online?code=" + m.code, token);
        sessionStorage.setItem(sessionKey, JSON.stringify(session.current));
        setSubscription(m.code!);
        accept(data.snapshot);
        return;
      }
      if (m.type === "resume") {
        const token =
          (message as { token?: string }).token ?? (await profile());
        const data = await request("/api/online?code=" + m.code, token);
        if (data.snapshot.side < 0) throw Error("Sem acesso à partida.");
        session.current = { code: m.code!, token };
        sessionStorage.setItem(sessionKey, JSON.stringify(session.current));
        setSubscription(m.code!);
        accept(data.snapshot);
        setStatus("Conectado");
        return;
      }
      const token = session.current?.token ?? (await profile());
      const payload =
        m.type === "choice"
          ? {
              ...message,
              id: crypto.randomUUID(),
              code: session.current?.code,
              revision: latest.current?.revision,
            }
          : { ...message, id: crypto.randomUUID() };
      let result;
      try {
        result = await request("/api/online", token, payload);
      } catch (e) {
        if (e instanceof TypeError)
          result = await request("/api/online", token, payload);
        else throw e;
      }
      session.current = { code: result.code, token };
      sessionStorage.setItem(sessionKey, JSON.stringify(session.current));
      setSubscription(result.code);
      accept(result);
      setStatus("Conectado");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha online");
      if (session.current) void sync().catch(() => {});
      if ((e as { status?: number }).status === 401) {
        localStorage.removeItem("rift-cloud-profile");
        sessionStorage.removeItem(sessionKey);
        session.current = null;
        latest.current = null;
        setSnapshot(null);
        setSubscription("");
      }
    }
  }
  function leave() {
    session.current = null;
    latest.current = null;
    sessionStorage.removeItem(sessionKey);
    setSubscription("");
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
