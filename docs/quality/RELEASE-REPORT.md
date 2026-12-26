# Release local 0.1.0

Classificação PLAYABLE_WITH_LIMITATIONS para V1–V4. O pacote é executável em localhost. Os gates completos permanecem abertos conforme [matriz](../implementation/CONSOLIDATION-V1-V4.md).

## Verificação

npm run release gera dist/release/arena-rift-xr-0.1.0.zip após QA. npm run test:production extrai e verifica interface e GLB. npm run test:e2e cobre navegador desktop e móvel. npm run test:ar e test:ar:poses usam fixtures. npm run qa:profile mede partidas aceleradas. Os logs locais estão em artifacts/qa/phase22-* e phase23-*.

## Execução

```powershell
npm ci
npm run dev:full
```

Abra http://127.0.0.1:5173. Para o ZIP extraído, execute node dist/server/index.cjs na raiz extraída e abra http://127.0.0.1:3001.

## Pendências

Validação física de AR e performance NOT_RUN. Regras completas de duplas, promoção de assets, jobs canceláveis, editor de conteúdo, temporadas e auditoria competitiva ainda pendentes. Não houve publicação externa.
