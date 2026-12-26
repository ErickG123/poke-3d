import { useState } from "react";
import type { BracketMatch } from "../../../packages/competition/src/index";
import { cloud } from "./cloud";
import { cloudProfile } from "./cloud-online";
interface Tournament {
  code: string;
  owner: string;
  you: string;
  players: string[];
  matches: BracketMatch[] | null;
}
export function OnlineTournament({
  play,
}: {
  play: (code: string, token: string) => void;
}) {
  const [code, setCode] = useState(""),
    [t, setT] = useState<Tournament | null>(null),
    [message, setMessage] = useState("");
  async function profile() {
    if (cloud) return cloudProfile();
    let token = localStorage.getItem("rift-profile");
    if (!token) {
      const r = await fetch("/api/profile", { method: "POST" });
      if (!r.ok) throw Error("Perfil indisponível");
      token = (await r.json()).token;
      localStorage.setItem("rift-profile", token!);
    }
    return token!;
  }
  async function request(path: string, method = "POST") {
    const token = await profile();
    const r = await fetch("/api/tournaments" + path, {
      method,
      headers: { Authorization: "Bearer " + token },
    });
    const data = await r.json();
    if (!r.ok) throw Error(data.error ?? "Falha na solicitação");
    return data;
  }
  async function action(path: string, method = "POST") {
    try {
      setT(await request(path, method));
      setMessage("");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha no servidor");
    }
  }
  async function join() {
    await action("/" + code + "/join");
  }
  async function enter(id: number) {
    try {
      const r = await request("/" + t!.code + "/play/" + id);
      play(r.code, r.token);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha ao entrar");
    }
  }
  return (
    <section className="studio-panel">
      <h2>Torneio online</h2>
      {!t ? (
        <>
          <button className="primary" onClick={() => void action("")}>
            Criar torneio online
          </button>
          <label>
            Código{" "}
            <input
              value={code}
              maxLength={6}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <button
            className="outline"
            disabled={code.length !== 6}
            onClick={() => void join()}
          >
            Inscrever perfil
          </button>
        </>
      ) : (
        <>
          <div className="section-toolbar">
            <b>Código {t.code}</b>
            <button
              className="outline"
              onClick={() => void action("/" + t.code, "GET")}
            >
              Atualizar
            </button>
          </div>
          <p>Participantes · {t.players.length}/8</p>
          <ul>
            {t.players.map((p) => (
              <li key={p}>
                {p}
                {p === t.you ? " · você" : ""}
              </li>
            ))}
          </ul>
          {!t.matches && t.owner === t.you && (
            <button
              className="primary"
              disabled={t.players.length < 3}
              onClick={() => void action("/" + t.code + "/start")}
            >
              Iniciar torneio
            </button>
          )}
          {t.matches && (
            <div className="cards">
              {t.matches.map((m) => (
                <article key={m.id} className="content-card">
                  <small>Rodada {m.round + 1}</small>
                  <p>{m.players.map((p) => p ?? "A definir").join(" × ")}</p>
                  {m.winner ? (
                    <b>Vencedor · {m.winner}</b>
                  ) : m.players.every(Boolean) && m.players.includes(t.you) ? (
                    <button
                      className="primary"
                      onClick={() => void enter(m.id)}
                    >
                      Jogar confronto
                    </button>
                  ) : null}
                </article>
              ))}
            </div>
          )}
          <button className="text-button" onClick={() => setT(null)}>
            Fechar torneio
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
