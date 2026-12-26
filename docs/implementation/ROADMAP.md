# Roteiro de releases

| Marco | Estado                                                                            |
| ----- | --------------------------------------------------------------------------------- |
| V1    | Jogável localmente; webcam física, revisão artística e performance alvo pendentes |
| V2    | Salas restauráveis e replays dos dois formatos; regras de duplas incompletas      |
| V3    | Studio básico, jobs de catálogo e promoção; editor e WebXR físico pendentes       |
| V4    | Elo individual e torneios básicos; temporadas e auditoria pendentes               |

Nenhum gate recebe READY sem seus critérios obrigatórios. Consulte a [matriz](CONSOLIDATION-V1-V4.md).

## DEPLOY 01

Build cloud e testes PostgreSQL locais disponíveis. Próxima validação externa é um preview autorizado com branch Neon isolado. Consulte o [runbook](../deployment/VERCEL-NEON.md).

## Expansão de catálogos

As fases 24–31 têm entregas verificáveis com limitações. A regressão integrada da fase 32 passou e a cobertura integral permanece pendente. Consulte o [relatório multicatálogo](../quality/MULTI-CATALOG-RELEASE.md). O pacote Pokémon permanece BLOCKED até o fornecimento autorizado.

## Ordem de retomada

1. Validar webcam física quando referência e operador estiverem disponíveis. Revisar arte e medir no notebook.
2. Validar casos extremos de alvos, itens, habilidades e efeitos de área de duplas 2.0.0. Ampliar testes de falhas e exploração.
3. Completar editor de criaturas e timeline, ampliar rollback e cobertura visual dos catálogos.
4. Validar WebXR e alinhamento compartilhado em dispositivos compatíveis.
5. Implementar temporadas, ranking por formato, seleção de equipes e auditoria competitiva.
6. Reexecutar os gates e registrar evidências antes de declarar READY.
