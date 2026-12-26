# Recuperação multiplayer

SQLite guarda snapshots versionados de salas individuais e duplas, escolhas privadas, histórico e deduplicação. Tokens são gravados como hashes SHA-256. Sockets e espectadores precisam reconectar. O relógio de turno usa tempo absoluto, incluindo indisponibilidade. Dados com versão incompatível são preservados e ignorados na restauração.

PASS tests/recovery.test.ts encerra o processo após confirmação de uma escolha, restaura ambos os modos, conclui o turno e verifica o resultado individual idempotente. PASS tests/server.test.ts cobre autorização, espectadores e ranking. O servidor persiste o snapshot antes de confirmar a escolha.

NOT_RUN interrupção forçada dentro de cada instrução SQL, falta de disco e migração de versões antigas. O snapshot é uma gravação SQLite atômica. Resultados e atualização de Elo usam transação e chave de partida. Duplas 2.0.0 acrescenta área, cura de aliado, tônicos e efeitos de campo. A versão anterior é incompatível com o novo resolvedor.

Execute npm run test:workspace -- server e npm test. Logs locais em artifacts/qa/phase22-recovery.log.
