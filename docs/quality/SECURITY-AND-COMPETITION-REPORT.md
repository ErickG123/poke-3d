# Segurança e competição

O servidor vincula 127.0.0.1. WebSocket valida origem, limita tamanho e frequência, verifica sessão e turno. HTTP de torneio exige perfil e origem local para mutações. SQL usa parâmetros. Câmera é processada no navegador. Tokens de retomada são persistidos como hashes. O perfil do navegador guarda seu token localmente.

PASS tests/server.test.ts cobre autorização de início de torneio, escolhas privadas e atualização única de Elo. PASS tests/recovery.test.ts verifica ausência dos tokens brutos nos snapshots individuais.

FAIL gate competitivo completo. Perfis são convidados, sujeitos a múltiplas identidades e conluio. Torneios usam equipes fixas, sem temporadas ou ranking de duplas. Não há moderação ou autenticação forte. Não exponha o servidor publicamente. Auditoria de abuso e testes de concorrência amplos permanecem pendentes.

PASS migração SQLite inicial com versionamento e transação em tests/database.test.ts. Ver [ADR 002](../architecture/ADR-002.md).

PASS auditoria npm após atualização do Vitest para 4.1.12. A auditoria anterior encontrou três alertas em dependências de desenvolvimento. A auditoria de produção não encontrou alertas. Evidência em artifacts/qa/final-npm-audit-all.json e verified-npm-audit.json.
