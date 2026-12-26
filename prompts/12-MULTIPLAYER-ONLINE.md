# Fase 12 — multiplayer online autoritativo

Leia BASE-COMUM.md. Implemente salas PvP reais para dois navegadores. Não exigir conta paga, infraestrutura pública ou câmera.

## Servidor e protocolo

- Definir lobby, sala privada/código convite, fila opcional local, ready, escolha de equipe, configuração de arena, início de partida, timer, escolha privada de cada jogador, resolução, término, revanche e encerramento. Permitir hospedar localmente/LAN quando ambiente permitir; documentar HTTPS quando necessário para câmera remota.
- Servidor cria instância da engine, valida formato/equipe, ações, sessão, turno e jogador. Usa seed sob autoridade do servidor. Cada comando tem ID, battleId, turnId, versão ou sequence esperado. Deduplicar, rejeitar stale/fora da vez e impedir que cliente determine dano, status ou vitória.
- Definir schemas versionados de Hello, Join, Ready, Choice, Ack, Error, EventBatch, Snapshot, Resume, Heartbeat, Leave, MatchEnded. Implementar evolução de protocolo mínima e erros acionáveis. Expor somente projeções visíveis a cada lado, sem revelar escolha antes do commit.
- Tratar timeout, abandono, reconexão, reentrega, mensagens fora de ordem, queda durante resolução e snapshot para ressincronização. Política de timeout/desistência e janela de reconexão documentadas. Evitar duplicação de partida/turno ou dois sockets controlando o mesmo jogador de forma indevida.
- Persistir resultados e metadados locais via SQLite; crash/restart deve ter comportamento documentado e consistente. Não prometer retomada após reinício se não implementada.
- Sessão local/guest com tokens aleatórios, expiração, validação de origem, limites por sala/conexão, tamanho de mensagens e rate limiting. Não expor câmera ou Studio. Não transmitir frames de vídeo. Registrar IDs técnicos e erros sem segredos.

## Cliente

- UI criar/entrar em sala, convite, pronto, escolha time, espera, tentativa de reconexão, indicador de conexão, batalha e revanche. Um cliente pode jogar em arena 3D e outro em AR.
- Consumir eventos/projeções e aplicar snapshots, evitando aplicar ação especulativa como resultado confirmado. Sync independente de duração de VFX.

## Testes e aceite

- Playwright com dois contextos independentes realmente conectados ao servidor joga até o fim; validar ocultação de escolhas e igualdade do estado público.
- Testes de mensagens inválidas, abuso, escolha duplicada, sequência stale, reconexão no meio do turno e no meio da animação, abandono e timeout.
- Latência e perda simuladas, teste de reentrega sem duplicação, integração SQLite.
- Testar uma sessão 3D e outra AR com fixture. Registrar limites do teste físico e de rede; não publicar servidor automaticamente.
