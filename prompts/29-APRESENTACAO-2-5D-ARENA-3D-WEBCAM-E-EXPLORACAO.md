# Fase 29 — apresentação 2.5D, arena 3D, webcam e exploração
Leia BASE-COMUM.md. Faça os catálogos funcionarem no mesmo motor gráfico e aproveite a técnica de criaturas em sprite sobre cenários tridimensionais. Preserve a identidade visual e as arenas próprias.
Arena e integração
- Validar scene root, sockets, câmera, iluminação, sombras, render order e billboard do Sprite Runtime com cada catálogo. Definir escala visual por espécie/forma autorizada e proporção com a arena, sem hardcodes no código do renderer.
- Usar os cinco campos existentes e, quando útil, gerar via Blender novas variações originais de iluminação/props/bioma. Reutilize todos os geradores e GLB, sem reproduzir cenários de jogos existentes. Garantir área livre, caminhos e posições para singles e doubles.
- Rever enquadramento de ataques e reações. Testar criaturas grandes/pequenas, alto/baixo, voadores, quadrúpedes, múltiplos alvos; efeitos legíveis, sem recorte, sprites flutuando, direção invertida, atravessamento indevido e escala oscilante.
- Implementar presets visuais próprios opcionais para o novo catálogo, iguais em funcionalidade ao modo original, com cores e UI coerentes. Evitar copiar marca, HUD ou interface de PokéBonk.
AR e exploração
- Usar AR Lab e TrackingProvider existente. Catálogo não altera pose/escala física da arena. Testar marcador, perda/recuperação, crop, espelhamento, modo manual explicitamente identificado, frame time, sombra de contato, alternância 3D sem perder turno.
- Integrar exploração em três dioramas existentes com criaturas autorizadas compatíveis. Criar rotas e animações de locomoção usando o grafo do jogo. Se não houver animação de deslocamento, apresentar somente comportamento suportado identificado. Não tentar retratar mapas de um jogo existente.
- Oferecer câmera e níveis de qualidade adequados à webcam frontal, sem exigir celular/headset. No modo móvel, manter detecção de capacidade/fallback existentes.
QA
- Capturar screenshots de todos os cenários com o catálogo novo de teste e o original, em frente/lado/traseira, attack hit/miss, troca, vitória e duplas. Usar inspeção real de evidências e corrigir problemas.
- Testar AR sintético com partida inteira, troca de catálogo fora de partida e perda do marcador. Se webcam física autorizada disponível, executar e registrar teste real separadamente; caso contrário NOT_RUN.
- Medir FPS, draw calls, memória, atlas/texturas e tempo de tracking/carregamento. Buscar estabilidade no notebook, com qualidade reduzida e cleanup. Não extrapolar números de hardware não testado.
