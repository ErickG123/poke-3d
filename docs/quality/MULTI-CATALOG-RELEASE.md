# Release multicatálogo

## Inventário e capacidades

| Catálogo            | Versão | Presente e instalado                                      | Jogável e pendências                             | Estado                    |
| ------------------- | ------ | --------------------------------------------------------- | ------------------------------------------------ | ------------------------- |
| Criaturas originais | 1.0.0  | 12 criaturas, 32 movimentos, cinco arenas e três dioramas | Individual e duplas, bot, local e online         | PLAYABLE_WITH_LIMITATIONS |
| Rift · Expedição    | 1.0.0  | 6 criaturas e 16 movimentos originais do projeto          | Individual, bot, local, online, espectador e AR  | PLAYABLE_WITH_LIMITATIONS |
| Pokémon             | —      | Nenhum pacote autorizado fornecido                        | Instalação e partidas específicas não realizadas | BLOCKED                   |

O exemplo reutiliza recursos originais existentes para verificar isolamento de IDs, sem representar espécies de terceiros. O pacote específico Pokémon não foi importado ou jogado.

## Verificação por fase

| Fase | Evidência                                                   | Estado |
| ---- | ----------------------------------------------------------- | ------ |
| 24   | tests/multicatalog.test.ts e ADR-003                        | PASS   |
| 25   | Testes de pasta, ZIP, hashes e entradas inseguras           | PASS   |
| 26   | Normalização XML explícita, tempos e renderer compartilhado | PASS   |
| 27   | Batalha e replay determinísticos                            | PASS   |
| 28   | tests/e2e/multicatalog.spec.ts no desktop                   | PASS   |
| 29   | AR sintético do catálogo demonstrativo e dioramas           | PASS   |
| 30   | Salas individuais e espectadores no desktop                 | PASS   |
| 31   | tests/catalog-jobs.test.ts, jobs e prévias                  | PASS   |
| 32   | Regressão integrada local e pacote extraído                 | PASS   |

PASS identifica os comportamentos delimitados na coluna de evidência e não a aprovação integral da fase. A release integral da fase 32 permanece FAIL por falta de cobertura completa dos critérios. A cobertura artística integral, a webcam física e o WebXR físico permanecem NOT_RUN. Duplas e competição ranqueada para pacotes externos permanecem indisponíveis. A revisão completa de habilidades, o editor de criaturas e a timeline completa continuam pendentes. A inspeção de desempenho em notebook e a matriz visual exaustiva de criaturas por cenário permanecem NOT_RUN. O suporte a formatos de entrada exige o contrato documentado em [produção](../assets/MULTI-CATALOG.md).

## Evidências locais

- Instalação por lockfile com `npm ci --offline` concluída.
- `npm run release` passou com 66 testes, checagens estáticas, build e validação de assets.
- `npm run test:e2e` passou com 20 testes e 4 fluxos móveis pulados pela configuração de testes.
- `npm run test:ar`, `test:ar:poses` e `test:ar:catalog` passaram com vídeo sintético. A pose inclinada e a oclusão tiveram perda temporária.
- `npm run test:production` validou o ZIP extraído, servidor, interface, GLB e o fluxo de produção de catálogo.
- `npm audit` informou zero vulnerabilidades.
- Logs em `artifacts/qa/multi-final-*.log` e `multi-final-audit.json`. Capturas em `artifacts/qa/e2e/` e `artifacts/qa/multicatalog/ar-demo.png`. A revisão visual amostral cobriu equipes, batalha e AR sintético.

## Execução

Com Node.js 24, execute `npm ci` e `npm run dev:full`. Abra http://127.0.0.1:5173 e selecione Pacotes de criaturas. O ZIP local está em `dist/release/arena-rift-xr-0.1.0.zip`.

Para instalar conteúdo autorizado, siga [produção](../assets/MULTI-CATALOG.md). Não houve publicação, push ou teste físico de webcam.
