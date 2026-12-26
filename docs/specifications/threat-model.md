# Modelo de ameaça local

| Risco               | Mitigação atual                                                   | Limite                                                       |
| ------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| Ação adulterada     | Zod, turno, sessão e motor autoritativo                           | Servidor destinado a localhost                               |
| Reentrega           | IDs por jogador e gravação idempotente de resultados              | IDs em memória até expiração da sala                         |
| Leitura de escolha  | Snapshots omitindo escolhas pendentes e RNG                       | Equipes e HP são públicos                                    |
| Roubo de sessão     | Tokens aleatórios, hashes em SQLite e origem local                | Tokens de retomada ficam em memória do cliente               |
| Abuso de mensagens  | Limite por conexão, tamanho máximo e limite de salas/espectadores | Proteção contra DDoS não implementada                        |
| Arquivo malicioso   | Extensões, tamanho, hashes, caminhos reais e esquema              | Revisão de direitos permanece responsabilidade do importador |
| Câmera              | Processamento local e encerramento de tracks                      | Nenhum vídeo enviado pelo protocolo                          |
| Ranking fraudulento | Resultado autoritativo e transação SQLite                         | Contas de convidado permitem múltiplas identidades           |

Não expor o servidor à internet. Autenticação forte, TLS de implantação, moderação e auditoria de produção permanecem fora do gate atual.
