# Relatório de entrega 0.1.0

Relatório histórico da primeira entrega. Para os resultados das fases 22 e 23, consulte [relatório atual](docs/quality/RELEASE-REPORT.md).

Classificação PLAYABLE_WITH_LIMITATIONS. O produto local é jogável. Os gates integrais V1–V4 permanecem abertos.

## Marcos

| Marco | Entrega verificável                                                | Estado        |
| ----- | ------------------------------------------------------------------ | ------------- |
| V0.1  | Catálogo original, cenas Blender, atlas e AR sintético             | Parcial       |
| V0.2  | Combate individual, bot, equipes e pass-and-play                   | Jogável       |
| V1    | Studio básico e pacote local                                       | Gate pendente |
| V2    | Salas, espectadores, replay individual, duplas online e exploração | Gate pendente |
| V3    | Editor básico e WebXR experimental                                 | Gate pendente |
| V4    | Elo, torneios locais e online, expansão de conteúdo                | Gate pendente |

## Verificações

- Node 24.18.0 e npm 11.5.2 no Windows. `npm ci` concluído.
- `npm run release` passou lint, TypeScript, 14 testes, build, validação de oito GLB, 2.016 quadros de sprites e efeitos. A suíte inclui 1.000 partidas simuladas.
- `npm run test:e2e` passou 13 testes de navegador e ignorou o teste longo de replay no perfil móvel. O replay completo foi exercitado no desktop. Duplas e criação de torneio foram testadas em desktop e móvel.
- `npm run test:ar` confirmou detecção, perda, recuperação e parada com vídeo sintético.
- `npm run qa:visual` gerou capturas desktop, móvel e contato das cinco arenas, revisadas visualmente.
- `npm run test:production` extraiu o ZIP em diretório temporário e verificou interface, canvas e GLB no servidor de produção.
- `npm audit --omit=dev` informou zero vulnerabilidades nas dependências de produção.

## Saídas

- Pacote local em `dist/release/arena-rift-xr-0.1.0.zip`.
- Interface e servidor compilados em `dist/web` e `dist/server`.
- Cenas de execução em `apps/web/public/generated`, fontes e previews em `artifacts/assets`.
- Evidências locais em `artifacts/qa`, incluindo `visual/arenas-contact.png`, `visual/desktop.png` e logs de validação.

## Limitações

Webcam física, WebXR em celular, alinhamento compartilhado e desempenho sustentado em notebook físico estão NOT_RUN. A arte foi revisada por amostragem. O editor de criaturas e movimentos, timeline completa e jobs canceláveis permanecem pendentes. Duplas usa regras simplificadas e não possui ranking ou replay exportável. Torneios online usam equipes fixas. Temporadas, proteção contra múltiplas identidades, auditoria competitiva e persistência de salas após reinício permanecem pendentes. Pacotes externos validados aguardam integração ao catálogo jogável.

## Execução

```powershell
npm ci
npm run dev:full
```

Abra http://127.0.0.1:5173. Para o pacote extraído, execute `node dist/server/index.cjs` na raiz extraída e abra http://127.0.0.1:3001. Os serviços ficam vinculados ao localhost.

O commit inicial e seu push contêm o README inicial. A implementação posterior permanece no workspace local, sem commit ou push adicional.

## Checklist de release

- PASS instalação limpa, build, testes automatizados, pacote extraído e execução local.
- PASS hashes e estrutura dos assets, catálogo e validação de efeitos.
- PASS rastreamento sintético e sincronização online em testes de integração.
- PARCIAL revisão artística, cobertura visual de efeitos, editor e regras de duplas.
- NOT_RUN webcam física, WebXR físico, alinhamento compartilhado e desempenho sustentado em hardware alvo.
- FAIL gates integrais V1–V4 por critérios obrigatórios ainda pendentes.

## Créditos e métricas

Geometrias, sprites, cenas e efeitos são gerados pelo projeto. A direção artística e as licenças das fontes estão descritas em `docs/assets/ART-DIRECTION.md`. As bibliotecas mantêm suas licenças nos respectivos pacotes. O build registra um aviso de chunk JavaScript acima de 500 kB, com aproximadamente 280 kB gzip no chunk principal. A meta de 30 FPS físicos continua sem medição.
