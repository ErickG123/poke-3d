# Fase 17 — editor de arenas, criaturas e efeitos

Leia BASE-COMUM.md. Evolua o Studio para criação assistida de conteúdo e edição de presets sem alterar o código do motor.

## Editor de arena

- Criar editor visual com viewport 3D, scene hierarchy, biblioteca de props próprios/autorizados, inspector de transform/material e componentes, ações selecionar/mover/rotacionar/escalar, grid/snap opcionais, duplicar, excluir com confirmação quando relevante, undo/redo, presets, seed e geração procedural.
- Definir schema de SceneDefinition com versões, referencias por IDs, transformações, slots de combatentes, sockets, câmeras, iluminação, climas, limites, áreas livres e rotas simples. Validar slots, interferência de props, bounds, escalas, referências e budgets.
- Integrar Arena Lab e geração Blender para tarefas que exigem export. Exportar pacote declarativo e GLB quando aplicável, com preview e manifesto. Importar sem execução de código, com validação e rollback. Preview desktop/AR e teste com singles/duplas.

## Editor de efeitos e conteúdo

- Estender Attack FX Lab para timeline de fases, parâmetros estruturados de emissão, trajeto, impacto, reação, cor, tamanho, intensidade, iluminação, easing, duração e som. Permitir editar presets próprios ou autorizados e comparar versões. Não permitir código arbitrário em shaders via input sem isolamento; usar formas parametrizadas.
- Criar formulário de criatura/move/estado, validar atributos, catálogo e cobertura de animações, preview e simulação de ataque. Evitar que edição em curso quebre partidas em andamento; fixar pacote/versão na criação da partida.
- Persistir rascunhos, exportar versões, histórico mínimo, undo/redo para operações essenciais e previews. Integrar CLI para o Codex gerar presets por configuração, sem interação manual necessária. Promover pacote somente após validação.

## Testes e aceite

- Criar uma arena customizada com props, slots e tema; salvar, recarregar, exportar, reimportar, validar e batalhar nela em 3D e AR com fixture.
- Alterar um efeito, testar previews hit/miss, versionar e reproduzir em combate. Testar configuração inválida, referência ausente, undo redo e recuperação.
- Testar edição concorrente/race onde aplicável, arquivos grandes e paths inseguros.
- Revisar UX e screenshots do editor, atalhos, navegação e responsividade desktop.
- Consolidar V3 e reexecutar testes das versões anteriores; explicitar status da validação física mobile.
