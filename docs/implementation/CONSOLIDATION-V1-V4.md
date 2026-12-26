# Consolidação V1–V4

Matriz da fase 22. Os gates completos continuam abertos. Consulte [REQUIREMENTS](REQUIREMENTS.md) para os requisitos históricos e os relatórios em docs/quality para limites das evidências.

| Gate | Requisito e implementação                                | Verificação e evidência                              | Status  |
| ---- | -------------------------------------------------------- | ---------------------------------------------------- | ------- |
| V1   | Combate individual e 32 movimentos                       | tests/battle.test.ts, tests/move-coverage.test.ts    | PASS    |
| V1   | Partida completa bot e pass-and-play                     | tests/e2e/release.spec.ts, local-complete.spec.ts    | PASS    |
| V1   | Atlas e enquadramento                                    | [visual](../quality/VISUAL-QA-REPORT.md)             | PASS    |
| V1   | Qualidade artística integral                             | revisão de articulações e impactos                   | NOT_RUN |
| V1   | AR sintético, perda e recuperação                        | npm run test:ar, test:ar:poses                       | PASS    |
| V1   | Webcam física e batalha física                           | [roteiro](../quality/AR-PHYSICAL-VALIDATION.md)      | NOT_RUN |
| V1   | Release local                                            | npm run release, test:production                     | PASS    |
| V2   | Salas, reconexão e espectadores                          | tests/server.test.ts, multiplayer.spec.ts            | PASS    |
| V2   | Recuperação de salas individuais e duplas                | tests/recovery.test.ts                               | PASS    |
| V2   | Duplas e replay versionado                               | tests/doubles-replay.test.ts, doubles-replay.spec.ts | PASS    |
| V2   | Área, cura de aliado, itens e campo                      | tests/doubles-rules.test.ts                          | PASS    |
| V2   | Regras completas e interações de habilidades             | revisão integral de casos extremos                   | NOT_RUN |
| V2   | Exploração                                               | captura visual e cena existente                      | NOT_RUN |
| V3   | Studio e editor declarativo básico                       | release.spec.ts                                      | PASS    |
| V3   | Jobs canceláveis, editor de criaturas e promoção jogável | implementação incompleta                             | FAIL    |
| V3   | WebXR e alinhamento físico compartilhado                 | dispositivos compatíveis necessários                 | NOT_RUN |
| V4   | Torneio e Elo individual                                 | tests/server.test.ts, competition.spec.ts            | PASS    |
| V4   | Temporadas, ranking por formato e auditoria competitiva  | implementação incompleta                             | FAIL    |
| V4   | Desempenho no notebook                                   | [performance](../quality/PERFORMANCE-REPORT.md)      | NOT_RUN |

## Falhas e prioridade

- Alta · duplas 2.0.0 cobre área, cura de aliado, itens e campo. Validar integralmente interações e habilidades antes de fechar V2.
- Alta · importação não promove conteúdo jogável e jobs não têm cancelamento. Implementar staging e promoção transacional em V3.
- Alta · ranking de convidados não oferece temporadas nem auditoria suficiente. Implementar elegibilidade e histórico em V4.
- Média · fixture inclinada perdeu rastreamento e a calibração focal é aproximada. Medir com referência física antes de ajustar o modelo.
- Média · revisão visual encontrou 114 quadros tocando bordas. Regeração corrigiu para zero.

## Ambiente e retomada

Windows, Node 24.18.0, npm 11.5.2, Codex CLI 0.177.4. Logs em artifacts/qa/phase22-* e phase23-*. Hardware físico não foi usado.

Próxima ação independente de hardware · ampliar testes de falhas, exploração e casos extremos de duplas. A validação física depende de webcam e referência. Depois seguir as pendências do [roteiro](ROADMAP.md).

## Classificação por marco

| Marco | Classificação             | Motivo                                                                                  |
| ----- | ------------------------- | --------------------------------------------------------------------------------------- |
| V1    | PLAYABLE_WITH_LIMITATIONS | Desktop e AR sintético funcionam. Webcam física e revisão artística integral pendentes. |
| V2    | PLAYABLE_WITH_LIMITATIONS | Salas e replays funcionam. Cobertura integral de duplas e exploração pendente.          |
| V3    | PLAYABLE_WITH_LIMITATIONS | Studio básico disponível. Promoção, jobs e validação móvel pendentes.                   |
| V4    | PLAYABLE_WITH_LIMITATIONS | Competição básica disponível. Temporadas, ranking por formato e hardening pendentes.    |
