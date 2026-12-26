import { OnlineTournament } from "./OnlineTournament";
import { useState } from "react";
import { bracket, advance } from "../../../packages/competition/src/index";
import type { BracketMatch } from "../../../packages/competition/src/index";
import {
  createBattle,
  resolve,
  bot,
} from "../../../packages/battle-engine/src/index";
export function CompetitionLab({
  onPlay,
}: {
  onPlay: (code: string, token: string) => void;
}) {
  const [count, setCount] = useState(4),
    [matches, setMatches] = useState<BracketMatch[]>([]),
    [ranking, setRanking] = useState<
      { name: string; rating: number; played: number }[]
    >([]),
    [status, setStatus] = useState("");
  function start() {
    setMatches(
      bracket(
        Array.from({ length: count }, (_, i) => "Participante " + (i + 1)),
      ),
    );
    setStatus("");
  }
  function next() {
    const m = matches.find((m) => !m.winner && m.players.every(Boolean));
    if (!m) return;
    let b = createBattle(
        [
          ["cinder", "bramble", "tidefin"],
          ["geode", "zephyr", "emberling"],
        ],
        m.id + 319,
      ),
      n = 0;
    while (b.phase === "choosing" && n++ < 500)
      b = resolve(b, [bot(b, 0), bot(b, 1)]);
    if (b.winner === null || b.winner < 0) {
      setStatus("Partida sem vencedor.");
      return;
    }
    setMatches(advance(matches, m.id, m.players[b.winner]!));
  }
  async function loadRanking() {
    try {
      const r = await fetch("/api/ranking");
      if (!r.ok) throw Error();
      setRanking(await r.json());
      setStatus("Ranking atualizado.");
    } catch {
      setStatus("Servidor indisponível. Inicie npm run dev:full.");
    }
  }
  return (
    <section className="studio-panel">
      <h2>Torneio local</h2>
      <p>
        Eliminação simples com partidas simuladas entre bots identificados.
        Estes resultados não alteram o ranking.
      </p>
      <label>
        Participantes{" "}
        <select
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        >
          {[3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <button className="primary" onClick={start}>
        Criar torneio
      </button>{" "}
      {matches.length > 0 && (
        <button
          className="outline"
          onClick={next}
          disabled={!matches.some((m) => !m.winner && m.players.every(Boolean))}
        >
          Simular próxima partida
        </button>
      )}
      <div className="cards">
        {matches.map((m) => (
          <article className="content-card" key={m.id}>
            <small>
              Rodada {m.round + 1} · partida {m.id + 1}
            </small>
            <p>{m.players.map((x) => x ?? "A definir").join(" × ")}</p>
            {m.winner && <b>Vencedor · {m.winner}</b>}
          </article>
        ))}
      </div>
      <OnlineTournament play={onPlay} />
      <h2>Ranking online</h2>
      <button className="outline" onClick={() => void loadRanking()}>
        Consultar ranking
      </button>
      {ranking.map((r, i) => (
        <div className="section-toolbar" key={r.name}>
          <b>
            {i + 1}. {r.name}
          </b>
          <span>
            {r.rating} pontos · {r.played} partidas
          </span>
        </div>
      ))}
      <p role="status">{status}</p>
    </section>
  );
}
