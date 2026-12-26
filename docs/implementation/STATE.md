# Estado de implementação

Versão do produto 0.1.0, regras individuais 1.2.0, duplas 2.0.0. Classificação PLAYABLE_WITH_LIMITATIONS. Gates completos V1–V4 permanecem abertos.

## DEPLOY 01

Build Vite para Vercel e backend PostgreSQL preparados. Testes locais usam duas instâncias e banco descartável. Neon real, Vercel Preview e produção permanecem NOT_RUN. Consulte o [relatório](../quality/DEPLOY-VERCEL-NEON-REPORT.md).

## Fases 24–32

O catálogo demonstrativo Rift · Expedição possui seis criaturas e 16 movimentos originais do projeto. Há instalação local versionada, normalização por metadados explícitos, prévias e jobs canceláveis. Batalhas individuais locais e online usam o mesmo motor. Consulte [release multicatálogo](../quality/MULTI-CATALOG-RELEASE.md).

Nenhum pacote Pokémon autorizado foi fornecido. Duplas e competição de pacotes externos continuam indisponíveis. A validação física de webcam permanece NOT_RUN.

## Fase 22

Combate local e online, 12 criaturas, 32 movimentos, cinco arenas e três dioramas. Atlas reenquadrados e auditados. AR local com diagnóstico, marcador A4 e controles de suporte. Webcam física e WebXR permanecem NOT_RUN. Salas individuais e duplas restauram snapshots SQLite após reinício. Replays versionados de ambos os formatos são reproduzíveis.

## Fase 23

Instruções por workspace, skills locais, regras e templates em .agents. Checagens de arquitetura e governança integradas a qa:all. Descoberta de instruções confirmada pelo Codex CLI 0.177.4 em seis diretórios.

## Pendências

- V1 · validação física de câmera, revisão artística integral e desempenho em notebook.
- V2 · alvos de área, cura de aliados, tônicos e efeitos de campo implementados. Falta validar integralmente habilidades, casos extremos, exploração e falhas.
- V3 · jobs e promoção de catálogos implementados. Editor de criaturas, timeline completa e alinhamento compartilhado permanecem pendentes.
- V4 · temporadas, ranking por formato, seleção de equipes em torneios e auditoria competitiva.
- Migração SQLite inicial versionada e transacional. Segurança de produção e migrações futuras permanecem pendentes. Servidor restrito a localhost.

## Retomada

Leia [roteiro](ROADMAP.md), [matriz](CONSOLIDATION-V1-V4.md) e [release multicatálogo](../quality/MULTI-CATALOG-RELEASE.md). Execute `npm run qa:all`, `npm run test:e2e` e `npm run test:ar:catalog`. Próxima tarefa independente de hardware · ampliar testes de falhas e exploração e validar os casos extremos de duplas.
