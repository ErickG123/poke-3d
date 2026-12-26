# Fase 10 — Asset Studio e automação operacional

Leia BASE-COMUM.md. Consolide as ferramentas de desenvolvimento em uma aplicação funcional e workflows CLI, acrescentando o que ainda falta. O usuário não precisa atuar como artista ou operador técnico.

## Painéis e funções

- Asset Registry: versões, origem, licenças, hashes, relações, cobertura, busca, detalhes e situação de exportação.
- Sprite Lab: preview real, câmera, ação/direção, timeline, frame, pivô, contato, fallbacks, comparação de versões e diagnóstico.
- Arena Lab: seleção de gerador e seed, preview de GLB, métricas de geometria, slots e bounds, comandos de regeneração, variantes e comparação do antes/depois.
- Attack FX Lab: presets e parâmetros, preview real, modos hit/miss, eventos e métricas.
- AR Lab: câmera, calibração, estado e diagnósticos de tracking, seleção de fixture.
- Battle Lab: times, seed, regras, eventos, projeções, replay JSON e simulação em lote com relatórios.
- Performance Lab: FPS/frame time, CPU/GPU quando observável, draw calls, recursos e profiling da cena e tracking.
- QA Center: histórico de execuções, relatórios e links locais para screenshots/traces, status e falhas reproduzíveis. Não fabricar métricas ou logs.

## Orquestração

Criar job runner local com lista permitida de operações parametrizadas (gerar/importar/validar/preview). Nada de execução arbitrária de comandos vindos do browser. Valide schemas, caminhos, limites, concorrência e cancelamento. Exponha estado queued/running/succeeded/failed/canceled, timestamps, log e artefatos. Garanta que cancelamento não deixe saída parcialmente promovida. Usar temporários e publicação atômica, cache e invalidação por config/source/hash.

O servidor deve ouvir localmente por padrão, exigir origem/configuração apropriada e separar Studio de jogo online. Não expor shell, filesystem amplo ou geração Blender a clientes PvP. Trate arquivos grandes e erros de toolchain, registre mensagens acionáveis. App Studio não deve exigir backend remoto. A CLI permanece uma forma independente de operar tudo e é usada pelo Codex e CI.

## Testes e aceite

- Criar via CLI e Studio uma variante de arena, rodar geração real quando Blender disponível, validar, carregar no renderer e capturar preview.
- Alterar preset de efeito, validá-lo e executá-lo em uma batalha de teste.
- Testes de job falho, timeout, cancelamento, cache hit, asset inválido e entrada com path traversal.
- UI se conecta a dados/execuções reais; nenhum indicador de job simulado apresentado como real.
- Verificar workflow com poucos comandos, sem edição manual em Blender. Documentar quais elementos podem ser gerados e quais dependem de insumos autorizados.
