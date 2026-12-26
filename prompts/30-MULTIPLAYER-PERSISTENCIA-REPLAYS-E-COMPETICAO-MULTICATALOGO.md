# Fase 30 — multiplayer, persistência, replays e competição multicatálogo
Leia BASE-COMUM.md. Preserve os fluxos implementados e integre a seleção de catálogo à autoridade do servidor.
Protocolos e salas
- Cada sala representa explicitamente catalogId, packageVersion, hash de conteúdo relevante, rulesetVersion, formato e arena. Validar no servidor existência/autorização do conteúdo, compatibilidade da equipe, participantes e escolha. Cliente nunca envia regras/dano arbitrários.
- Suportar criar/entrar em sala com o catálogo selecionado, convite, pronto, escolhas privadas, turnos, reconexão, timeout, desistência, resultados e espectador conforme implementação existente. Não misturar catálogos; incompatibilidade mostra diagnóstico e instrui a instalar pacote autorizado localmente.
- Sincronizar apenas dados de partida e eventos necessários. Não transferir automaticamente recursos protegidos ou arquivos privados entre clientes. Servidor com conteúdo autorizado e jogadores com versão compatível são pré-requisitos para sessões correspondentes. Modos de visualização independentes.
- Persistir partidas com versão fixa, IDs, snapshots e eventos. Integrar ao mecanismo de recuperação desenvolvido na Fase 22 quando disponível; corrigir pendências que afetem isolamento e determinismo. Nunca aplicar ação ou resultado duas vezes.
- Replays compartilham schema versionado, com catálogo/ruleset/data compatíveis, checkpoints e eventos. Integrar singles e doubles conforme capacidades reais; import/export sem embutir mídias restritas. Quando versão ausente, mostrar estado de incompatibilidade em vez de executar com outro catálogo.
Competição
- Restringir torneios, rankings e histórico a catálogo/formato/temporada versionados. Resultados autoritativos e transacionais, elegibilidade explícita. Preservar rating e torneios originais.
- Por padrão, catálogo externo pode participar de partidas casuais. Só habilitar ranking para formato/pacote validado, com autorização e critérios de competição satisfeitos. Não prometer proteção absoluta contra múltiplas identidades ou conluio.
- Preservar segurança, privacy, logs, rate limits, autorização de salas, instâncias de engine e separação de Studio.
Validação
- Dois contextos de navegador e um espectador jogam partida completa com cada catálogo. Testar 3D/AR fixture, ações duplicadas/stale, reconexão, timeout, divergência de versão, sessão original e pacote ausente.
- Testar restaurar servidor quando a persistência estiver implementada, replays singles/doubles, torneios com escolha de equipe e ranking por catálogo conforme capacidades.
- Executar testes de migração/privacidade e provar que resultados, equipes e replays originais continuam válidos. Não expor serviço publicamente.
