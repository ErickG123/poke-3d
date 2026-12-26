# Fase 24 — arquitetura multicatálogo e preservação do modo original
Leia BASE-COMUM.md. Audite o estado após fases 22/23, sem assumir que todos os gates foram concluídos. Verifique versões reais, módulos, IDs, manifests, bancos, geração Blender, sprite runtime, eventos, formatos, UI, salas, replays, ranking e testes. Execute baseline com comandos existentes. Inspecione release antes de executar para não publicar externamente.
Implementação
- Inventarie os 12 personagens, 32 movimentos, cinco arenas e três dioramas informados. Verifique quais realmente existem, respectivas versões, assets, presets, tipos/habilidades/itens e dependências. Registre testes com o conteúdo real.
- Defina catálogo base original imutável e catálogos importados com namespace, versão e estado de instalação. Resolve IDs compostos; compatibilize IDs antigos por migração/adaptador e teste saves/replays existentes.
- Defina seleção de experiência por catálogo, permitindo que "Criaturas originais" continue o modo padrão. O modo "Pacotes de criaturas" permite escolher/instalar catálogos. Identifique pacote Pokémon somente se conteúdo autorizado correspondente estiver efetivamente instalado.
- Separe escolha de catálogo, formato singles/doubles, modalidade bot/local/online/espectador/exploração/replay e apresentação 3D/AR. Evite multiplicação de engines e renderers. A mesma arena original pode receber combatentes de catálogos distintos em partidas diferentes.
- Revise tipagem e schemas de entidades, referências, regras e versões. Implemente registry, resolver, snapshot de conteúdo, validação de compatibilidade, carregamento por demanda. O conteúdo da partida fica fixo até encerramento/replay.
- Preserve persistência, equipes, progresso, histórico, rankings e sessões do modo original por namespace; implemente migrações reversíveis quando aplicável. Não sobrescrever banco real; teste em cópia de dados de teste.
- Crie ADR, mapa de dependências, especificações e critérios por fase. Documente estado de catálogo installed/validated/active/incomplete/disabled e bloqueios de promoção.
Aceitação
- Modo original abre e termina partida real antes/depois da alteração.
- Teste dois catálogos (segundo pacote original de demonstração) com IDs iguais em namespaces diferentes e isolamento de equipes, replays e dados.
- Catálogo ausente/inválido não quebra menu, não altera catálogo original e apresenta erro acionável.
- Testes de versões, migração e regras de compatibilidade. Registre baseline e decisões.
