# Fase 18 — torneios, ranking e partidas organizadas

Leia BASE-COMUM.md. Construa um modo competitivo local/online opcional com regras claras e sem serviços pagos obrigatórios.

## Domínio

- Perfis de jogador locais ou contas/sessões conforme arquitetura. Necessidade de identidade persistente para ranking deve ser explicitada. Se houver autenticação, usar biblioteca consolidada, hash de credenciais, sessão segura, limites e proteção contra abuso. Não coletar dados desnecessários.
- Implementar formato de torneio eliminatório como mínimo, com participantes, inscrição, seeding, byes, bracket, lobbies, confirmação, resultados e avanço. Definir desempates, ausência, desconexão, desistência, revanche permitida, finalização e cancelamento. Suportar torneio pequeno hospedado no servidor de desenvolvimento.
- Ranking por formato e temporada configurável. Definir algoritmo (ex.: Elo simples documentado), inicialização, atualização, empates, partidas elegíveis, status e histórico. Resultados originados apenas de partidas autoritativas elegíveis. Atualização de rating e resultado em transação SQLite, idempotência por battleId, proteção contra processamento duplicado, query de ranking paginada.
- Permissões do organizador, jogador/espectador, códigos de convite, visualização de bracket e ranking, replays e relatórios públicos sem revelar informações privadas. Evitar ranking de partida offline não confiável.
- Mitigações básicas de abuse/spam, colusão e desconexões repetidas, com registros e limites transparentes. Não alegar anti-cheat absoluto. Sem monetização e sem compras internas.

## Testes e aceite

- Rodar torneios de 3, 4 e 8 participantes quando suportado, byes, finais, desistência, empate e desconexão. Testar reinício de servidor e consistência em transações.
- Teste de ranking com resultados repetidos, concorrência, empate, partida inválida e paginação.
- Playwright executa fluxo de organizador e participantes reais ou bots identificados, conectados ao servidor.
- Verificar UI legível, bracket e placar em desktop/mobile, vínculos de replay e proteção de permissão.
- Registrar limitação de escala e documentação de implantação local; não abrir serviço externo automaticamente.
