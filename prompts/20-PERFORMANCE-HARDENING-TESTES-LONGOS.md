# Fase 20 — otimização, resiliência e hardening

Leia BASE-COMUM.md. Faça otimização orientada por evidência, segurança defensiva e testes de longa duração em todas as modalidades.

## Performance

- Medir baseline por dispositivo/OS/navegador/resolução/perfil: cold e warm startup, frame time p50/p95/p99, FPS, CPU/GPU quando disponíveis, render calls, triângulos, texturas, memória, tempo de tracking, latência de input/backend e tempo de resolução. Separar desktop 3D, AR fixture, AR física quando disponível, doubles, dioramas, mobile suportado e Studio.
- Investigar hotspots via profiler. Priorizar atlas, batching/instancing, geometry reuse, pooling de partículas, lazy loading, cache, descarte, redução de DPR e quality presets, simplificação glTF e texturas compatíveis. Evitar regressão visual e redução de qualidade indiscriminada.
- Defender contra resize, mudança de visualização rápida, tab background, falta de WebGL, context lost/restored, câmera ocupada, permissão revogada e tracking instável. Recuperar estado de partida e garantir cleanup de render loops, timers, WebSocket e MediaStream.
- Exercitar geração longa/cancelamento e entradas defeituosas de assets; impedir processos Blender órfãos quando controláveis. Cache e versionamento reproduzíveis.
- Realizar testes longos de batalhas e simulação multi-sala. Definir carga realista no hardware e medir uso de recursos. Detectar vazamentos com baseline e tendências, reexecutar após correções.

## Segurança

- Auditar dependências com ferramentas disponíveis, contratos Zod, validação e limites de conteúdo/mensagens, escape de strings, path traversal, autenticação/autorização, sessão e origem, WebSocket abuse, upload/import local seguro. Reavaliar Studio exposto ao servidor.
- Proteger câmera e arquivos. Verificar ausência de tráfego de frames para rede, logs sem credenciais, tokens ou paths sensíveis desnecessários; só coletar evidências mediante ação clara.
- Testar reconexão, replay e ranking com entradas malformadas e reentrega. Testar concorrência SQLite e migrações com backups/dados de teste, evitando ações destrutivas a dados reais.
- Documentar ameaças, severidade, correções, pendências e limites. Auditoria não implica garantia de segurança.

## Aceitação

- Comparar métricas antes/depois sob mesmas condições, demonstrando ganhos ou justificando tradeoff.
- Perfis gráficos sustentam meta definida para hardware testado; se insuficiente corrigir e relatar. Não inventar benchmark de notebook indisponível.
- Suítes longas reproduzíveis com duração/quantidades, seeds, falhas e evidências. Sem erros bloqueantes e sem regressão visual relevante nos caminhos suportados.
- Dependências e riscos classificados; resolva falhas prioritárias e reexecute.
