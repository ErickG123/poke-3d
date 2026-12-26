# apps/server

Transporte HTTP/WebSocket e persistência SQLite em src/.

Valide mensagens, sessão e turnos. Preserve escolhas privadas e transações idempotentes. Não exponha tokens.

Jobs de catálogo usam operações permitidas e entrada local fixa. Preserve versões desativadas para sessões e replays.

O backend cloud usa PostgreSQL com transações e locks de sala. Preserve recibos idempotentes, autenticação e projeções sem escolhas privadas. Não importe SQLite, filesystem ou jobs locais nas funções de api/.

Verificação `npm test — tests/server.test.ts`.
