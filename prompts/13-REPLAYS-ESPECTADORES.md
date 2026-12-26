# Fase 13 — replays, espectadores e apresentação

Leia BASE-COMUM.md. Implemente replays reproduzíveis e espectadores sem autoridade de jogador.

## Replay

- Formato versionado com engine/ruleset/content version, seed quando apropriado, entradas confirmadas, eventos, checkpoints e estado final. Diferenciar registro privado de replay compartilhável. Redigir escolhas/informações privadas antes de exportação pública conforme o formato.
- Persistir replays de partidas locais e online. Validar integridade via schema e hashes; migração/fallback para versões incompatíveis. Não permitir execução de código em payload.
- Viewer com play/pause, velocidade, passo de turno, seek por snapshot/índice, saltar efeitos, mudança de câmera/perspectiva e alternância 3D/AR. O seek cancela VFX e reconstrói exatamente o estado de destino. Evitar flash de eventos repetidos e vazamentos.
- Export/import JSON validado e lista com data, equipes permitidas, arena, duração, resultado. Não incluir vídeo da webcam nem segredos. Oferecer captura local opcional do render se autorizado; não coletar mídia por padrão.

## Espectadores

- Sala com acesso de espectador separado; receber eventos públicos/snapshots, acompanhar início tardio e reconexão. Não pode enviar comandos de batalha. Política de acesso por sala e atraso opcional competitivo.
- Modo broadcast 3D com HUD legível, seletor de câmera e controles ocultáveis para gravação própria.
- UI de histórico, compartilhar código de sessão conforme autorização e export local.

## Testes e aceite

- Partida real gravada e reproduzida termina com hash/snapshot correspondente. Comparar seek e execução linear em múltiplos turnos e velocidade.
- Verificar eventos de troca, derrota, status, ataques e modo AR com fixture.
- Playwright 2 jogadores + 1 espectador em contextos separados; espectador ingressa no meio, reconecta e não altera partida.
- Replay inválido, grande demais ou versão desconhecida falha com feedback útil. Garantir privacidade de escolhas/dados.
- Inspecionar screenshots de timeline e vista cinematográfica, corrigir problemas de composição.
