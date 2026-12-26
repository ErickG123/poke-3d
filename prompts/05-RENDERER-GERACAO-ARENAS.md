# Fase 05 — motor visual, cenários e arenas

Leia BASE-COMUM.md. Transforme os recursos gerados em arenas visualmente acabadas e navegáveis.

## Renderer compartilhado

- Criar ciclo de vida do renderer, carregamento de GLB/texturas, descarte de recursos, controle de câmera desktop, iluminação, sombras, composição, resize e fallback de capacidade gráfica. Separar simulação, render loop e controle de câmera.
- Definir SceneRoot, ArenaRoot, CreatureSlots, EffectRoot, UIAnchor e debug overlays. Escalas relativas ao tamanho físico da arena. Usar sockets/pontos documentados para posições de combatentes, origem dos efeitos, câmera e partículas.
- Integrar sprites animados em 3D com sombra de contato e iluminação coerente; não aplicar materiais ou filtros que descaracterizem pixel art. Manter legibilidade de frente, de lado e em rotação.
- Criar controles desktop orbit/zoom/pan com limites, presets de vista, reset e modo cinematográfico. Movimento cinematográfico não pode tirar combatente ou HUD do enquadramento. Transições com opção reduzida.
- Gerenciar qualidade gráfica low/medium/high/auto. Renderizar partículas e props de modo eficiente, instancing quando útil. Exibir métricas de FPS e diagnósticos no Studio; sem overlays de debug no jogo final por padrão.

## Três arenas iniciais originais

1. Bosque Luminoso: gramado, árvores estilizadas, rochas, trilhas próprias, vegetação e luz suave.
2. Cratera Celeste: minerais/cristais, rochas esculpidas, iluminação colorida e terreno vulcânico estilizado, sem obstruções visuais.
3. Costa dos Ventos: areia/rochas, água estável, espuma/ondas discretas e elementos costeiros.

Os nomes são propostas ajustáveis. Gerar as composições e variações por script Blender; criar plataforma de leitura visual clara e bordas orgânicas. Usar uma versão diorama compacta para AR e a mesma linguagem visual em apresentação desktop. Evitar água com variação artificial de escala e elementos atravessando os combatentes. Não copiar mapas existentes.

## Validação

- Rodar gerador e importar GLB em navegador real; verificar escala, posição, normais, UV, materiais, iluminação e carregamento.
- Capturar screenshot de todas as arenas em ângulos diferentes com dois combatentes; comparar com a especificação de estilo e corrigir problemas.
- Testar troca de arena, resize, carregamento inválido, descarte de objetos e cenas repetidas. Estimar contagem de draw calls, triângulos, tempo de carregamento e FPS com hardware disponível.
- Garantir que ambos os slots, hitboxes visuais e pontos de efeitos estejam livres de props. Adicionar validador automatizado de bounds.
- Teste E2E de arena 3D funcional com render real e controles.

Entregue arena visual e documentação de geração; ainda não declare batalha completa.
