# DEPLOY 01 — Relatório local

## Arquitetura entregue

Vite serve o frontend estático. `api/[...path].ts` atende HTTP e `api/socket.ts` exporta o servidor WebSocket Node. As duas funções usam o mesmo serviço de domínio e PostgreSQL. O servidor SQLite desktop permanece independente.

As migrations 001–003 criam perfis, salas, participantes, escolhas, eventos, recibos, resultados, histórico de rating, equipes, torneios, limites e arquivo histórico. O serviço usa JSONB para snapshots versionados e dados de domínio. Regras e conteúdo são fixados por partida.

## Matriz de verificação

| Área                 | Evidência                                                        | Estado                    |
| -------------------- | ---------------------------------------------------------------- | ------------------------- |
| Desktop e SQLite     | npm run qa:all e regressão local                                 | PASS para suíte executada |
| Build cloud          | npm run build:vercel                                             | PASS local                |
| PostgreSQL 17 local  | migrations limpas, reaplicação e atualização incremental         | PASS                      |
| Migração SQLite      | fixture, dry-run, importação repetida e hashes                   | PASS                      |
| Duas instâncias HTTP | npm run qa:deploy, transações, duplicação, revisão e privacidade | PASS                      |
| Reinício e timeout   | processo reiniciado e deadline expirado                          | PASS                      |
| WebSocket            | handshake e leitura entre processos locais                       | PASS                      |
| Duplas e torneios    | comandos, replay de duplas e avanço de chave                     | PASS local                |
| Navegador            | dois Chromium, individuais, duplas e catálogo demo               | PASS                      |
| Offline e câmera     | jogo local sem API, permissão negada e câmera ausente            | PASS simulado             |
| Assets               | inventário, hashes e bundling de funções sem SQLite              | PASS                      |
| Neon real            | nenhuma conexão remota autorizada                                | NOT_RUN                   |
| Vercel Preview       | nenhum deploy autorizado                                         | NOT_RUN                   |
| Produção             | nenhuma publicação realizada                                     | NOT_RUN                   |
| Webcam física        | equipamento não validado nesta fase                              | NOT_RUN                   |

## Limitações

O ambiente local usa PostgreSQL descartável e um servidor HTTP que simula o roteamento da plataforma. Isso não valida o roteamento, TLS, duração, pooling ou custos reais da Vercel/Neon. A função WebSocket precisa de verificação em preview autorizado.

O build estático inclui o catálogo demonstrativo original redistribuível. Catálogos privados continuam locais. A importação SQLite arquiva salas e torneios históricos sem retomada automática dessas partidas no cloud. Temporadas não existem no produto atual. A política de convidados ainda exige revisão antes de competição pública.

O chunk Three.js excede 500 kB sem compressão. O relatório de build registra tamanhos e a checagem contabiliza arquivos estáticos. Latência entre regiões, uso prolongado, limites de custo e tracking físico permanecem pendentes.

## Resultados reproduzíveis

- `npm ci --offline` concluiu no ambiente local.
- `npm run release` passou com 66 testes e quatro verificações adicionais de efeitos.
- `npm run test:e2e` passou com 20 testes e quatro fluxos móveis pulados.
- `npm run test:ar`, `test:ar:poses` e `test:ar:catalog` passaram com fixtures sintéticas.
- `npm run test:production` validou o ZIP desktop extraído.
- `npm run build:vercel` verificou 57 arquivos estáticos, com 9.656.756 bytes no total. O bundle de funções medido pelo esbuild, sem dependências externas, somou 122.364 bytes.
- `npm run qa:db` validou atualização incremental, reaplicação e importação SQLite em schema descartável.
- `npm run qa:deploy` verificou comandos simultâneos, duplicação, privacidade, timeout, reinício, atualização WebSocket entre processos, duplas, torneios e navegador.
- `npm audit` informou zero vulnerabilidades.

Logs locais em `artifacts/qa/deploy-*.log`. Capturas em `artifacts/qa/deploy-catalog-battle.png` e `deploy-camera-error.png`. Métricas em `artifacts/qa/deploy-browser-metrics.json` registram a navegação local e não representam latência Vercel ou Neon.

## Fontes consultadas

- [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [WebSockets](https://vercel.com/docs/functions/websockets) e [limites](https://vercel.com/docs/functions/limitations)
- [Runtime Node](https://vercel.com/docs/functions/runtimes/node-js) e [Fluid compute](https://vercel.com/docs/fluid-compute)
- [Pool da Vercel](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package)
- [Conexões Neon](https://neon.com/docs/connect/choose-connection) e [pooling](https://neon.com/docs/connect/connection-pooling)
- [Integração Neon](https://neon.com/docs/guides/neon-managed-vercel-integration)

Consulte o [runbook](../deployment/VERCEL-NEON.md) para configuração e recuperação.
