# Mapa de módulos

As arestas permitidas estão em [dependencies.json](dependencies.json). A checagem lê imports TypeScript e detecta ciclos entre workspaces. Os pacotes expõem entradas em seus package.json. Imports relativos legados para essas entradas continuam aceitos.

| Workspace                | Responsabilidade                                         |
| ------------------------ | -------------------------------------------------------- |
| apps/web                 | Interface React, estado de tela, câmera e cliente online |
| apps/server              | HTTP, WebSocket, SQLite local e PostgreSQL cloud         |
| apps/studio              | Labs e editores incorporados ao web                      |
| packages/catalog         | Definições e registro de catálogos, movimentos e arenas  |
| packages/battle-engine   | Regras individuais determinísticas                       |
| packages/battle-protocol | Schemas de mensagens                                     |
| packages/doubles         | Regras de duplas                                         |
| packages/replay          | Serialização e reconstrução de partidas                  |
| packages/competition     | Chaves e Elo                                             |
| packages/ar-tracking     | Coordenadas, diagnóstico e hit-test                      |
| packages/effects         | Presets visuais e som                                    |
| packages/renderer        | Cena Three.js e ciclo de recursos                        |
| packages/scene-content   | Schema de cenários declarativos                          |

tools contém scripts de geração e validação. tests reúne Vitest e Playwright. As dependências externas estão no package.json raiz e no lockfile. O servidor usa SQLite do Node 24 com migração versionada na inicialização. O armazenamento de catálogos, normalização e jobs locais ficam em apps/server.

Há acoplamento conhecido em apps/web/src/main.tsx e apps/server/src/index.ts. Extraia features ou serviços incrementalmente com testes de comportamento. O grafo atual é acíclico entre workspaces. Imports relativos ainda são usados em lugar dos nomes públicos em muitos pontos.

As funções em api/ usam os serviços cloud de apps/server/src. Consulte [ADR 004](ADR-004.md) e o [runbook](../deployment/VERCEL-NEON.md).
