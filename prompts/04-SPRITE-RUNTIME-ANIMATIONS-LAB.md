# Fase 04 — sprites direcionais, animações e Sprite Lab

Leia BASE-COMUM.md. Desenvolva o runtime de animação e a produção automatizada de sprites originais. O visual deve funcionar em ambiente 3D e em perspectiva variável na webcam.

## Geração e importação

- Gerar criaturas originais por processo reproduzível. Priorize formas 3D estilizadas com scripts Blender para renderizar sprites pixelados em câmera ortográfica, ou técnica de pixel art original automatizada adequada. Use silhueta, paleta, anatomia, proporções, detalhes e expressões distintas. Gere material de referência sem replicar designs existentes.
- Renderizar imagens com fundo transparente, câmera, framing, escala, direção, iluminação, pixel density e paleta consistentes. Gerar spritesheet/atlas com padding seguro e metadados por quadro. Mantenha fontes para regeneração e previews.
- Implementar animações específicas por anatomia (bípede, quadrúpede, voadora e outras classes). Idle, walk/locomoção quando aplicável, ataque físico, conjuração/disparo, hit, derrota e vitória. Não usar o mesmo rig de quatro patas em bípede. Usar movimento de centro de massa, apoio de pés e antecipação/impacto. Registrar fallbacks de animação de forma específica; nenhuma animação obrigatória pode estar ausente no release.
- Tratar retratos originais para HUD e seleção de equipe. Suportar sprites autorizados importados via catálogo sem alteração que viole as condições de licença.

## Runtime

- Atlas loader, texture filtering nearest quando apropriado, alpha, UV, pivô, offset, flip somente quando válido, escalas por espécie e normalização de direção.
- Seletor de direção por ângulo relativo entre orientação da criatura e câmera. Histerese para evitar troca excessiva entre direções. Definir comportamento no topo, baixo e vista traseira.
- Sistema de clips com frames temporizados, loop, transição, cancelamento, duração, callbacks e eventos de sincronização (windup, cast, impact, recovery).
- Billboard controlado (vertical, orientável conforme o modo), sombra de contato e ordenação correta. Evitar depth fighting, recorte, tremulação, sprite flutuando no chão ou ficando espelhado indevidamente.
- Compartilhar implementação entre browser, arena AR, Studio e replay.

## Sprite Lab

Criar tela com lista de criaturas, visualizador 3D e 2D, seletor de animação/direção, rotação de câmera, step de frame, velocidade, grid de referência, pivô, bounds, estado e versão. Expor relatório de falhas e captura de previews. Integrar CLI sprites:validate.

## Aceitação

- As seis criaturas têm silhuetas próprias e animações essenciais visíveis; verificar poses distintas em screenshots/contact sheets.
- Testes de metadados, tempo de frame, direção em fronteira, reset e fallback.
- Teste visual de cada anatomia, todas as direções disponíveis e principais ações. Inspecionar sequências, corrigir contatos dos pés, offsets e recortes.
- Teste in-game e no Studio; não aprovar com base apenas em atlas válido.
- Arquivar sprites e manifestos reproduzíveis, documentando limitações artísticas honestamente.

Registre evidências e avance.
