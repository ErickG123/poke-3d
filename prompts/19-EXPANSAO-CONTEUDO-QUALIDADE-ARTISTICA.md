# Fase 19 — expansão de catálogo, visual e animações

Leia BASE-COMUM.md. O objetivo é aumentar a variedade sem sacrificar a qualidade visual nem inserir assets faltantes.

## Conteúdo

- Auditar as seis criaturas, 16 ataques, três arenas e dioramas iniciais. Identificar padrões fracos: silhuetas semelhantes, cores sem contraste, pixel density inconsistente, pivô, animações robóticas, sombra/escala, VFX repetitivo, terreno vazio, water shader instável, interface pouco legível.
- Melhorar art direction e geradores até corrigir os defeitos, usando capturas antes/depois e testes em tempo real. A estética é original; não replicar assets ou designs de jogos existentes.
- Meta inicial V4: 12 criaturas originais, 32 movimentos, cinco arenas e três dioramas completos, com variação de anatomias e funções de combate. Expandir incrementalmente. Se a qualidade ou capacidade efetiva impedir atingir meta, registrar itens incompletos e classificá-los corretamente no relatório. Não preencher slots de catálogo com clones de baixa qualidade.
- Criar variantes visuais próprias quando úteis, com identificação consistente e comportamento de animação correto. Garantir que todos os movimentos sejam jogáveis, balanceados preliminarmente e possuam VFX e documentação próprios.
- Criar ao menos duas arenas adicionais geradas, como bioma gelado e ruína/estádio original; composição modular e variações de seed. Verificar slots para singles e doubles. Preservar transparência e aparência em AR.
- Melhorar qualidade da água, folhagem, materiais, sombras e iluminação sem sacrificar 30 FPS no perfil suportado. Configurar LOD/pooling/instancing ou presets conforme medição.
- Ampliar SFX originais/autorizados, feedback de UX, efeitos ambientes e opção silent. Manter créditos e versionamento. Nenhuma trilha protegida.

## Validação artística sistemática

- Gerar contact sheets de todas as criaturas/direções, ações e frames de impacto, previews de GLB e screenshots de todas as arenas com quatro criaturas onde aplicável.
- Inspecionar diferenças por bioma, legibilidade do HUD com fundos distintos, anatomias e efeitos. Corrigir problemas reais. Registrar critérios aprovados, exemplos e screenshots.
- Rodar matriz criatura × ataque × direção básica × arena, com amostragem documentada de combinações e cobertura total dos assets. Verificar falhas de referência, posicionamento e frames.
- Executar simulações de balanceamento e testes de regressão para novos dados. Atualizar registry, manifestos, docs e versões.
