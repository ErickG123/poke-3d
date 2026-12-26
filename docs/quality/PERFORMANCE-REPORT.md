# Performance desktop

Harness npm run qa:profile, dados em artifacts/qa/performance/battles.json. Chromium headless com SwiftShader, 960 × 640, DPR 1, qualidade baixa nas 20 partidas aceleradas. Um frame por turno, sem esperar animações. A cobertura gráfica adicional executou os 32 movimentos em qualidade alta.

- 20/20 partidas concluídas, seeds 0–19.
- Primeiros dois frames da cena de sondagem · 67,2 ms. Inclui criação e espera de RAF, não carregamento completo de assets.
- Frame time p50 33,3 ms, p95 50 ms. Resolução de turno p50 0,2 ms, p95 0,4 ms.
- Amostras de 50–61 draw calls, duas texturas. Heap JS informado pelo navegador ficou em 10 MB no início e fim. A precisão do contador é limitada.
- Não há baseline equivalente anterior à correção dos sprites. Os números não comprovam estabilidade de memória GPU.

A meta de 60 FPS desktop e 30 FPS em notebook físico permanece NOT_RUN em hardware alvo. Sessões longas com quatro criaturas, replay grande e salas simultâneas ainda precisam de medição.
