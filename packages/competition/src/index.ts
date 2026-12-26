export interface BracketMatch {
  id: number;
  round: number;
  position: number;
  players: [string | null, string | null];
  winner: string | null;
}
export function bracket(players: string[]): BracketMatch[] {
  if (
    players.length < 3 ||
    players.length > 8 ||
    new Set(players).size !== players.length
  )
    throw Error("Participantes inválidos");
  const size = 2 ** Math.ceil(Math.log2(players.length)),
    matches: BracketMatch[] = [];
  // Place top seeds in opposite halves, then advance byes.
  const order: number[] = [0, 1];
  while (order.length < size) {
    const n = order.length;
    const next: number[] = [];
    for (const x of order) next.push(x, 2 * n - 1 - x);
    order.splice(0, order.length, ...next);
  }
  for (let round = 0, count = size / 2; count >= 1; round++, count /= 2) {
    for (let pos = 0; pos < count; pos++) {
      const pair: BracketMatch["players"] =
        round === 0
          ? [
              players[order[pos * 2]] ?? null,
              players[order[pos * 2 + 1]] ?? null,
            ]
          : [null, null];
      matches.push({
        id: matches.length,
        round,
        position: pos,
        players: pair,
        winner:
          round === 0 && (!pair[0] || !pair[1]) ? (pair[0] ?? pair[1]) : null,
      });
    }
  }
  return propagate(matches);
}
function propagate(matches: BracketMatch[]): BracketMatch[] {
  for (const m of matches) {
    if (m.round === 0) continue;
    const prev = matches.filter((p) => p.round === m.round - 1);
    m.players = [
      prev[m.position * 2]?.winner ?? null,
      prev[m.position * 2 + 1]?.winner ?? null,
    ];
  }
  return matches;
}
export function advance(
  original: BracketMatch[],
  id: number,
  winner: string,
): BracketMatch[] {
  const matches = structuredClone(original),
    m = matches.find((x) => x.id === id);
  if (
    !m ||
    m.winner ||
    !m.players[0] ||
    !m.players[1] ||
    !m.players.includes(winner)
  )
    throw Error("Resultado inválido");
  m.winner = winner;
  return propagate(matches);
}
export function elo(
  a: number,
  b: number,
  result: 0 | 0.5 | 1,
  k = 24,
): [number, number] {
  const delta = Math.round(k * (result - 1 / (1 + 10 ** ((b - a) / 400))));
  return [a + delta, b - delta];
}
