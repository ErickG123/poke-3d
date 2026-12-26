# Prompt mestre — desenvolver Arena Rift XR de ponta a ponta

Atue como responsável técnico pelo desenvolvimento do Arena Rift XR. Trabalhe no repositório atual e implemente o jogo conforme o pacote de especificações. O resultado final deve ser um produto jogável executado no navegador, com conteúdo real, arte própria gerada por automação, ferramentas de produção de assets, realidade aumentada pela webcam do notebook, batalhas por turnos, multiplayer e evolução planejada por releases.

Leia primeiro `LEIA-ME.md`, `BASE-COMUM.md` e os arquivos `prompts/00-*.md` até `prompts/21-*.md`. Se os arquivos estiverem em uma subpasta, localize-os pelo nome. Caso esteja lendo o Markdown consolidado, considere cada seção correspondente como o arquivo indicado e use os títulos como índice. Preserve trabalhos existentes, identifique o estado do repositório e adapte o plano ao que já está implementado. Se não houver projeto, inicialize-o. Não crie um segundo projeto paralelo.

## Modo de execução

- Execute as fases na ordem, respeitando as dependências e mantendo as funcionalidades entregues.
- Não se limite a criar documentos, mocks ou recomendações. Implemente, execute e teste o produto.
- Siga o ciclo SDD em cada fase. Defina critérios verificáveis, atualize documentação, implemente, execute testes, revise o resultado e registre evidências.
- Mantenha `docs/implementation/ROADMAP.md`, `docs/implementation/STATE.md`, matriz de requisitos/testes, decisões arquiteturais e pendências. Ao iniciar uma nova sessão, leia esses arquivos e as mudanças existentes antes de retomar.
- Escolha soluções de implementação dentro do escopo sem solicitar decisões rotineiras. Não bloqueie o projeto por hardware indisponível, rede, um modelo de IA ou ferramenta opcional. Investigue caminhos alternativos, execute testes com fixtures reproduzíveis e registre a limitação real.
- Faça automação de assets e cenários parte da implementação. Gere scripts Blender Python, exporte GLB, renderize previews, valide e corrija visualmente. Use recursos próprios/originais e importações autorizadas; não copie código, personagens, sprites, níveis, interface, texturas ou áudio de jogos proprietários.
- Quando uma fase exigir acesso a equipamento, teste tudo que puder automaticamente e deixe uma verificação física delimitada se o dispositivo não estiver disponível. Nunca alegue ter realizado o teste físico a partir de uma simulação.
- A cada marco, execute a suíte completa do que já existe. Se encontrar regressões, investigue e corrija. Entregue o marco jogável mesmo se uma funcionalidade de um marco posterior tiver um bloqueio externo independente.
- Não publique serviços, abra portas públicas ou faça commits/pushes externos sem autorização. Faça todos os demais passos locais necessários, dentro das permissões do ambiente.
- Se precisar encerrar a sessão, registre o ponto exato de retomada, arquivos alterados, resultados de testes e o próximo comando concreto. Não declare o projeto completo se existirem critérios obrigatórios pendentes.

## Resultado esperado

Ao término, forneça instruções de instalação e execução testadas no ambiente, relatório das versões entregues, evidências de qualidade técnica e visual, caminhos dos arquivos de saída, comandos reproduzíveis, pendências explicitamente classificadas e próximos passos apenas para dependências externas realmente ausentes.

Comece agora pela inspeção do repositório e pela próxima fase ainda não concluída. Se o repositório estiver vazio, comece pela fase 00.

## Expansão multicatálogo

Após a auditoria das fases 22 e 23, leia [a base multicatálogo](docs/specifications/BASE-MULTICATALOGO.md) e os prompts 24–32. Retome pela primeira fase incompleta conforme [STATE](docs/implementation/STATE.md). Preserve o modo original e importe somente recursos locais autorizados.
