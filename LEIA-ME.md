# Arena Rift XR — pacote de desenvolvimento

**Versão do planejamento** 1.0 · 25/12/2026

O objetivo é construir um jogo original de batalhas de criaturas em navegador, em 2.5D, com uma arena de realidade aumentada rastreada pela webcam integrada do notebook. A produção de conteúdo deve ser automatizada. O projeto começa no Windows, sem depender de headset, celular, GPU dedicada ou trabalho manual de modelagem. Recursos de celular entram numa etapa posterior.

A referência visual discutida é a combinação de sprites direcionais com cenários tridimensionais estilizados, conhecida em diversos jogos. A identidade, as criaturas, os cenários, os efeitos, a interface e as regras específicas desta plataforma serão próprios. O importador também suportará pacotes externos que o responsável tenha autorização para usar, com rastreabilidade e sem copiar arquivos internos de jogos existentes.

## Como executar

1. Extraia este pacote na pasta do repositório, preferencialmente em `planning/arena-rift-xr/`. Não é necessário ter código existente.
2. Abra essa pasta no Codex com acesso ao terminal e ao repositório.
3. Envie o conteúdo de `PROMPT-MESTRE.md` ao Codex. Ele deve ler `BASE-COMUM.md` e os prompts da pasta `prompts/`.
4. O agente mantém o progresso em `docs/implementation/ROADMAP.md` e `docs/implementation/STATE.md`, executa cada fase, valida os resultados e avança.
5. Para retomar após uma troca de sessão, envie novamente o prompt mestre. Se quiser conduzir uma fase de cada vez, envie o prompt da fase e peça que o agente leia a base comum. Os arquivos numerados são autocontidos quanto às tarefas específicas, com a base comum compartilhada.

Não é necessário enviar todos os prompts na mesma mensagem. A execução pode ser feita em várias sessões, com continuidade pelo estado versionado.

## Caminho de releases

| Marco | Fases | Resultado |
|---|---|---|
| V0.1 | 00–06 | Protótipo gráfico e AR da webcam, com assets reproduzíveis |
| V0.2 | 07–09 | Batalha jogável local, equipes e bot |
| V1 | 10–11 | Versão desktop e webcam validada, com ferramentas fundamentais |
| V2 | 12–15 | Multiplayer, replays, duplas e exploração AR |
| V3 | 16–17 | Mobile AR compatível e editor de cenários/efeitos |
| V4 | 18–21 | Torneios, ranking, expansão de conteúdo, otimização e release completa |

O primeiro marco V1 não precisa esperar os recursos das versões futuras. Não confunda um teste com câmera gravada com validação física do rastreamento.

## Ordem dos arquivos

| Fase | Objetivo |
|---|---|
| 00 | Especificação, arquitetura e regras do projeto |
| 01 | Monorepo, infraestrutura e qualidade |
| 02 | Blender e produção procedural |
| 03 | Catálogo, importação e direitos de uso |
| 04 | Sprites, animações e Sprite Lab |
| 05 | Motor gráfico, arenas e arte |
| 06 | AR Lab e rastreamento por webcam |
| 07 | Motor de batalha e integração |
| 08 | Ataques, VFX, som e Attack FX Lab |
| 09 | Interface, equipes, modo local e bot |
| 10 | Asset Studio e ferramentas operacionais |
| 11 | QA e release V1 |
| 12 | Multiplayer |
| 13 | Replays e espectadores |
| 14 | Batalhas em duplas e expansão de regras |
| 15 | Exploração e cenários no espaço real |
| 16 | Mobile AR e alinhamento compartilhado |
| 17 | Editor de arenas e efeitos |
| 18 | Torneios e ranking |
| 19 | Expansão de conteúdo, animações e arte |
| 20 | Performance, hardening e testes de longa duração |
| 21 | QA integrada, publicação técnica e release V4 |

## O que você precisa fazer

- Permitir que o Codex execute comandos no ambiente de desenvolvimento.
- Permitir acesso à webcam no navegador quando estiver testando a câmera física.
- Disponibilizar uma referência física compatível (por exemplo, um marcador impresso ou outro suporte) para validar rastreamento real quando houver possibilidade. O pipeline também oferece vídeos e imagens de teste com poses conhecidas, além de um modo independente sem marcador que funciona como composição de vídeo e é identificado como tal.
- Fornecer apenas conteúdo externo que você tenha autorização para utilizar, se desejar. O jogo original inicial não depende dessa etapa.
- Revisar o resultado visual quando quiser. Modelagem, configuração de efeitos e produção de assets não devem ser tarefas obrigatórias para o usuário.

A instalação do Blender local e a validação da webcam podem depender das capacidades e permissões do ambiente. O agente deve seguir trabalhando em tudo que não depender dessas limitações, documentando o que foi efetivamente testado.
# Expansão multicatálogo

As fases 24–32 estão em `prompts/`. A base e o relatório ficam em [base multicatálogo](docs/specifications/BASE-MULTICATALOGO.md) e [release](docs/quality/MULTI-CATALOG-RELEASE.md). Para instalar conteúdo autorizado, consulte [produção local](docs/assets/MULTI-CATALOG.md).

