# Fase 27 — adaptação do novo catálogo ao combate e VFX
Leia BASE-COMUM.md. Faça a segunda experiência jogar partidas efetivas com o motor de regras próprio existente. O objetivo é usar conteúdo fornecido pelo pacote com uma adaptação explícita e testável. Não reconstruir o conjunto de regras de um jogo existente.
Engine e mapeamento
- Audite CreatureDefinition, MoveDefinition, BattleFormat, BattleState, eventos e schemas atuais. Crie adaptador de dados do pacote para stats, afinidades/tipos, recursos, habilidades, itens e movimentos suportados pelas regras próprias. Preserve IDs externos como referências opcionais e mantenha namespace/versão em toda resolução.
- Defina formatos do catálogo (singles, doubles quando implementado), tamanhos de equipes, movimentos permitidos, condições de vitória, alvos e compatibilidade. Configure valores e efeitos sem importar regras desconhecidas automaticamente. Documente mapeamentos de propriedades fornecidas e diferenças de comportamento. Não usar identidade do personagem como lógica.
- Criar tabela de cobertura de moves: ready, requires-mapping, unsupported, invalid. Movimentos sem comportamento definido não podem ser selecionados como se funcionassem. Oferecer relatório e configurações geráveis pelo agente. Cada criatura jogável deve ter escolhas válidas suficientes para a regra do formato.
- Reusar RNG e eventos determinísticos, troca, derrota, dano, miss, status, itens, clima e terreno. Validar ações e garantir que visual, HP e estado sejam coerentes. Não alterar resultados do modo original.
- Adapte bot para escolha por catálogo, regras, alvos e disponibilidade. Teste partidas reais entre combatentes do pacote com troca e término.
Efeitos originais
- Reutilizar e ampliar a biblioteca própria de efeitos parametrizados (fogo, água, gelo, elétrico, vegetação, energia, rocha, impacto, cura, defesa). Configurar variações por movimento autorizado importado, sem reproduzir animações ou efeitos distintivos de outro jogo.
- Mapeie windup/cast/impact/recovery, sockets, projétil, trajetória, área, hit/miss, reação, defesa e derrota. Ataques múltiplos e duplas devem respeitar ordem de eventos. Usar áudio original/autorizado e ausência de áudio como estado claro.
- Integrar Attack FX Lab e CLI; gerar prescrição de efeito a partir dos dados adaptados, com revisão visual, metadados e validação. Nunca aplicar dano pelo VFX.
Aceitação
- Testar cada movimento marcado jogável, inclusive alvos, custo, miss, hit e ações sem dano. Verificar determinismo, invariantes e replay.
- Gerar relatório de cobertura por criatura e movimento. Realizar partidas completas usando dados de pacote de teste original ou pacote autorizado disponível. Visualizar todos os grupos de efeitos no renderer real.
- Executar suíte original e comparar resultados. Corrigir regressões na engine ou na apresentação.
