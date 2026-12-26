# Fase 07 — motor de batalha determinístico

Leia BASE-COMUM.md e a especificação de regras original. Implemente o núcleo real de combate, sem dependência do renderer ou da webcam.

## Modelo

- Definir estados setup, choosing, locked/resolving, forcedSwitch, finished e aborted, com transições e invariantes explícitos. Validar equipes de 1–3 na primeira versão, criaturas ativas, limites de stats, configuração do formato, conjunto de movimentos e recursos.
- Receber ações attack, switch, item (quando permitido pelo formato), wait/surrender. Validar fase, jogador, criatura, alvo, recurso, disponibilidade, status e duplicidade. Não consumir recursos com ação rejeitada. Escolhas dos jogadores são privadas até resolução. Ação inválida retorna erro de domínio.
- Implementar ordem por prioridade, velocidade e desempate reproduzível, fórmula de dano e matriz de tipos original, hit/miss/crítico com RNG seeded, efeitos físicos/especiais, estados persistentes e temporários, habilidades e itens iniciais, trocas voluntárias e obrigatórias, derrotas e vitória/empate. No início e fim dos turnos, aplicar efeitos de clima, terreno e status conforme regra versionada. Resolver condições simultâneas sem estado inconsistente.
- Implementar recursos de movimentos, cooldown/usos ou energia conforme decisões da fase 00; impedir loops ou turnos impossíveis se todos os movimentos ficarem indisponíveis.
- Expor estado imutável/snapshots, projeções públicas/privadas, event schema versionado, sequência monotônica e RNG explícito. Somente domínio determina dano e efeitos. Evento moveStarted, moveResolved, damage, heal, status, switch, faint, turnEnd e battleEnd com parâmetros semânticos, sem detalhes de animação desnecessários.
- Criar simulador CLI e Battle Lab com seed, times, ações e log. Permitir reprodução determinística e export JSON. Validar a sequência de eventos em integração com renderer, inicialmente sem exigir VFX final.

## Testes

- Testes unitários tabulares de cada regra e 16 moves; cálculos de limites, imunidade/resistência, empates, status, miss, crítico, troca, cura, vencedor, desistência.
- Testes de invariantes e sequências aleatórias com seed (HP nunca negativo/maior que máximo, uma única criatura ativa por lado, efeitos não repetidos indevidamente, nenhuma ação pós-fim). Testar mutação de estado, entradas inválidas e comandos repetidos.
- Rodar milhares de partidas com bot simples/ações válidas e watchdog; registrar seeds dos erros e resolver.
- Testar replay com mesma seed e entradas, igualdade de snapshots/eventos; testar que seed diferente pode variar resultado sem quebrar invariantes.
- Teste de contrato engine-renderer e mudanças de modo 3D/AR preservando partida.

## Aceite

Um fluxo real de batalha começa, aceita escolhas válidas, resolve turnos e finaliza. Não há regra escondida no componente de UI. Relatório de cobertura por ação e regra, baseline de balanceamento sem alegar competitividade antes dos testes de usuário.
