# DEPLOY 01 — Critérios

## Escopo

O frontend Vite e as funções HTTP/WebSocket compartilham o domínio. PostgreSQL guarda a autoridade online. SQLite, geração de assets e Studio continuam disponíveis no desktop.

| Critério                          | Verificação                               | Estado        |
| --------------------------------- | ----------------------------------------- | ------------- |
| Build estático e funções          | build:vercel e verificação de bundle      | PASS local    |
| Migrations e importação histórica | qa:db em PostgreSQL descartável           | PASS local    |
| Estado entre instâncias           | qa:deploy com dois processos              | PASS local    |
| Idempotência e privacidade        | comandos simultâneos, recibos e projeções | PASS local    |
| Duplas e torneios                 | comandos e avanço de chave em qa:deploy   | PASS local    |
| Webcam e fallback                 | testes AR existentes e modo offline       | Ver relatório |
| Vercel e Neon reais               | preview autorizado com smoke HTTPS/WSS    | NOT_RUN       |

## Riscos

| Risco                      | Mitigação                                                  |
| -------------------------- | ---------------------------------------------------------- |
| Encerramento de função     | Persistência transacional e reconexão                      |
| Conexões excessivas        | Pool limitado, consultas incrementais e monitoramento      |
| Exposição de escolhas      | Projeções públicas sem escolhas privadas                   |
| Vazamento de assets locais | Inventário de hashes e build restrito                      |
| Banco de ambiente errado   | Migrations com ambiente explícito e branches separados     |
| Abuso de convidados        | Limites persistentes e revisão antes de competição pública |

O [relatório](../quality/DEPLOY-VERCEL-NEON-REPORT.md) distingue testes locais de verificações cloud. O [runbook](../deployment/VERCEL-NEON.md) descreve a operação.
