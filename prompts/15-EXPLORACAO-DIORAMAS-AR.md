# Fase 15 — exploração de cenários no ambiente real

Leia BASE-COMUM.md. Desenvolva experiência independente de batalha, capaz de exibir dioramas e cenários originais vivos na webcam e no desktop.

## Experiência e geração

- Modo Exploração no menu. Catálogo de dioramas, seleção de ambiente, composição AR por marcador ou composição manual identificada, ajuste de escala, posição/orientação e controles de câmera em desktop.
- Criar ao menos três dioramas originais automatizados: vila modular com caminhos, bosque com níveis e trilha, ruínas minerais com plataforma e detalhes. Aproveitar geradores, criar arquitetura própria, props e decoração coerentes.
- Implementar habitantes/criaturas andando por rotas, pausas, interações ambientais simples, idle, animações coerentes com terreno e anatomia. Não atravessar props ou flutuar; usar waypoints/navmesh simplificada ou grafo navegável testado. Sem combate obrigatório.
- Criar água, folhagem, poeira, ambientação e iluminação dinâmica leve. Animação ambiental deve preservar formas e escala, sem oscilações visuais estranhas.
- Definir cena inteira (diorama compacta) e modo de posicionar objeto individual. Permitir selecionar criatura por interface, inspecionar dados e acionar animações de demonstração. Se houver gestos via MediaPipe, trate como opcional experimental e mantenha controle mouse/teclado.
- Manter tracking e cenas independentes. Perda de marcador conserva estado simulado e recupera pose de maneira suave. Descartar recursos quando trocar diorama.
- Exportar parâmetros e presets autorizados; integração com Arena Lab e registro de origem.

## Testes e aceite

- Render, visualização e navegação em três cenários; teste de colocação, escala, troca, reset e perda/recuperação.
- Teste de rotas, colisões simplificadas, posições e animações em sequências longas com seeds; revisar screenshots e gravações.
- Playwright percorre modo 3D e AR com fixture sem regressão de batalha.
- Medir recursos e FPS de cada cenário. Teste de webcam física quando possível, com limitações registradas.
- Consolidar V2 com relatório de todas as fases 12–15 e reexecutar QA V1.
