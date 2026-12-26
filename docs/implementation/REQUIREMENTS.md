# Matriz de requisitos

A matriz detalhada de consolidação e evidências está em [CONSOLIDATION-V1-V4](CONSOLIDATION-V1-V4.md). PASS básico identifica apenas o critério observável indicado.

## DEPLOY 01

Os critérios e riscos estão em [DEPLOY-01](../specifications/DEPLOY-01.md). A matriz de evidências locais e cloud está no [relatório](../quality/DEPLOY-VERCEL-NEON-REPORT.md).

## Expansão multicatálogo

Consulte a matriz por fase em [MULTI-CATALOG-RELEASE](../quality/MULTI-CATALOG-RELEASE.md) e os critérios completos em [base multicatálogo](../specifications/BASE-MULTICATALOGO.md) e prompts 24–32.

| ID   | Fase | Critério                               | Verificação                                                   | Estado  |
| ---- | ---- | -------------------------------------- | ------------------------------------------------------------- | ------- |
| R00  | 00   | Regras e contratos                     | docs/specifications/rules.md                                  | PASS    |
| R01  | 01   | Build e servidor locais                | release, test:production                                      | PASS    |
| R02  | 02   | Cenas GLB e fontes                     | asset:validate                                                | PASS    |
| R03  | 03   | Catálogo e referências                 | catalog.test.ts, move-coverage.test.ts                        | PASS    |
| R03B | 03   | Importação externa com procedência     | tools/import-assets.mjs                                       | NOT_RUN |
| R04  | 04   | Atlas 8 direções e 7 ações             | sprites:validate, qa:visual-audit                             | PASS    |
| R04B | 04   | Cobertura artística integral           | revisão física e visual                                       | NOT_RUN |
| R05  | 05   | Cena e controles orbitais              | E2E, capturas                                                 | PASS    |
| R06  | 06   | Marcador sintético                     | test:ar, test:ar:poses                                        | PASS    |
| R06B | 06   | Webcam física estável                  | AR-PHYSICAL-VALIDATION.md                                     | NOT_RUN |
| R07  | 07   | Batalha determinística                 | battle.test.ts, move-coverage.test.ts                         | PASS    |
| R08  | 08   | Efeitos por movimento                  | effects:validate, qa:profile                                  | PASS    |
| R09  | 09   | Batalha local e bot                    | release.spec.ts, local-complete.spec.ts                       | PASS    |
| R10  | 10   | Studio completo com jobs               | editor básico, jobs ausentes                                  | FAIL    |
| R11  | 11   | Gate completo V1                       | hardware e revisão artística                                  | FAIL    |
| R12  | 12   | Clientes e espectador                  | multiplayer.spec.ts                                           | PASS    |
| R13  | 13   | Replay íntegro e seek                  | extended.test.ts, doubles-replay.test.ts                      | PASS    |
| R14  | 14   | Duplas completas                       | área, itens e clima testados, revisão de habilidades pendente | FAIL    |
| R15  | 15   | Três dioramas e rotas                  | exploração e revisão integral                                 | NOT_RUN |
| R16  | 16   | WebXR e alinhamento físico             | hardware compatível                                           | NOT_RUN |
| R17  | 17   | Editor completo                        | editor básico de cenas e efeitos                              | FAIL    |
| R18  | 18   | Torneios e ranking completos           | temporadas e formatos pendentes                               | FAIL    |
| R19  | 19   | 12 criaturas, 32 movimentos e 5 arenas | catálogo e assets                                             | PASS    |
| R20  | 20   | Performance e hardening em alvo        | PERFORMANCE-REPORT.md                                         | NOT_RUN |
| R21  | 21   | Gate integrado V4                      | consolidação                                                  | FAIL    |
