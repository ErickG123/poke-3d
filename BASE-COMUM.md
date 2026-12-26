# Base comum — requisitos permanentes para todas as fases

## 1. Produto e identidade

Arena Rift XR é um jogo original de batalhas de criaturas. A experiência combina pixel art direcional e arenas 3D estilizadas, com uma apresentação cinematográfica em desktop e composição AR pela webcam. A referência de mercado serve para orientar a técnica 2.5D e a legibilidade visual. Criaturas, nomes, efeitos, cenários, interface, áudio e identidade devem ser originais, produzidos no projeto ou fornecidos com direitos adequados. O código e os recursos de jogos existentes não devem ser reproduzidos, extraídos ou espelhados. Contribuições e fontes externas precisam de manifesto e atribuição. Não presuma que uma licença de código autoriza os assets associados.

## 2. Hardware e fluxo de trabalho

- Plataforma principal inicial: Windows 11, notebook, webcam integrada, mouse e teclado.
- O navegador deve funcionar sem headset e sem celular. A arena virtual é sempre acessível sem câmera.
- A AR com marcador deve ter caminho real de captura e rastreamento, modo de calibração e recuperação. A composição manual do vídeo e o modo de teste são explicitamente diferenciados de rastreamento.
- A câmera física exige permissão e referência visível, e o agente deve respeitar privacidade. Processar os frames localmente por padrão, não transmitir nem gravar em segundo plano. Interromper tracks ao sair da visualização.
- O celular e o headset não são pré-requisitos iniciais. Não declarar AR móvel compatível sem consulta de capacidades e validação posterior.
- O responsável não precisa modelar, animar ou editar assets manualmente. Automatizar Blender, geração de sprites, partículas e previews. Quando houver limitação artística, melhorar o pipeline, usar criação original autorizada ou reduzir complexidade visual sem quebrar o requisito. Não substituir conteúdo final por primitivas de debug sem declarar a situação.
- Usar som original ou de fontes autorizadas, sem recriar músicas de jogos existentes ou buscar gravações protegidas. Caso não haja áudio autorizado, manter o jogo funcional com opção silenciosa e informar o estado.

## 3. Escopo de conteúdo

V1 tem pelo menos seis criaturas originais completas, 16 ataques funcionais com VFX próprios, três arenas estilizadas completas, modos de batalha contra bot e local no notebook, equipes de 1 a 3, um combatente ativo por equipe, interface de combate e modos 3D e webcam. V2 acrescenta PvP remoto, replays, espectadores, equipes de até seis e duplas, exploração de dioramas. V3 acrescenta AR móvel compatível e edição de conteúdo. V4 acrescenta torneios, ranking, expansão de conteúdo e QA final. O marco V1 deve funcionar offline após preparação dos assets e dependências, salvo recursos explicitamente online.

O agente define previamente regras próprias, uma matriz de tipos original e números iniciais equilibrados e registra versões. Mecânicas gerais de combate por turnos podem incluir HP, velocidade, precisão, energia/usos limitados, efeitos, prioridades, itens, clima, terreno e trocas. Não importar bancos inteiros de dados de jogos ou reconstruir seus personagens.

## 4. Arquitetura e stack

Monorepo TypeScript strict com apps/web, apps/server, apps/studio e packages para battle-engine, battle-protocol, renderer, sprite-runtime, animation-system, effects, ar-tracking, multiplayer, catalog e shared. Utilizar React, Vite, Three.js, React Three Fiber quando trouxer benefício; integração AR.js ou alternativa comprovada por teste de compatibilidade, isolada por adaptadores. Node.js, WebSocket, SQLite local inicial, Zod para contratos. Blender 5.2 LTS com patch de manutenção compatível e API Python; fixar versão real instalada. Escolher gerenciador de pacotes e runtime Node suportados após verificar documentação oficial atual. Fixar versões e registrar lockfile. OpenCV.js, MediaPipe e WebXR entram conforme necessidade e viabilidade. Não adicionar frameworks redundantes se testes e arquitetura funcionarem com solução menor. Sempre verificar documentação oficial vigente antes de fixar uma API.

O motor de batalha é uma máquina de estados pura e determinística, independente da interface, do AR, do áudio e da renderização. Entrada validada e RNG com seed explícito. Eventos de domínio versionados e separados de VFX. O servidor é autoritativo em multiplayer. Proteger informações privadas por jogador. Toda apresentação consome projeções e eventos; animar nunca altera o cálculo de dano. Timings cosméticos não determinam regras. Interrupção, skip de animação, troca de modo visual e reconexão devem recuperar um snapshot consistente.

A renderização usa sistema de coordenadas e escala documentados, uma cena compartilhável e um nó raiz para posicionamento AR. O runtime de tracking entrega poses e estado por interface estável. A UI mantém recurso de acessibilidade, navegação por teclado e indicação de estado.

## 5. SDD e documentação viva

Cada fase deve:
1. Ler AGENTS.md do repositório e docs existentes. Verificar git status antes de alterar. Preservar mudanças não relacionadas.
2. Especificar regras, fluxo do usuário, requisitos com IDs estáveis e critérios de aceitação verificáveis em `docs/specifications/`.
3. Implementar e integrar. Evitar duplicações, exemplos que não são utilizados, dados falsos em produção, arquivos vazios e testes que só verificam mocks.
4. Executar testes unitários, contratos, integração, E2E e visuais pertinentes. Executar typecheck, lint e build. Fazer revisão real dos screenshots e registrar feedback objetivo.
5. Registrar relatório e evidências em `docs/quality/` e `artifacts/qa/<fase>/<run>`. Atualizar `docs/implementation/STATE.md`, ROADMAP, matriz requisito-teste, documentação de execução, decisões e limitações. Atribuir status PASS, FAIL, BLOCKED, NOT_RUN com motivo para cada critério.
6. Corrigir defeitos encontrados e repetir testes. Se uma dependência externa estiver indisponível, isole-a, mantenha as entregas não dependentes e registre exatamente como completar a validação.

Proposta de documentação permanente:
- README.md com setup, comandos, rotas, modo câmera, solução de problemas e requisitos.
- AGENTS.md enxuto com padrões de execução, fontes de verdade, instruções por diretório, checklist de QA e regras de proveniência.
- docs/architecture/ com diagramas, ADRs, contratos, limites, transições e implantação.
- docs/specifications/ com regras do jogo, catálogo, AR, VFX, UI, segurança, testes e aceitação.
- docs/assets/ com guias de estilo, especificações, licenças, manifestos, budgets e validação.
- docs/quality/ com planos, relatórios, defeitos, screenshots enumerados e resultados.
- docs/implementation/STATE.md e ROADMAP.md para continuidade. Registrar versões, comandos e referências da evidência sem armazenar segredos.

## 6. Automação e qualidade

- Scripts de bootstrap, dev, build, lint, typecheck, testes, E2E, asset:import, asset:generate, asset:validate, asset:preview, arenas:generate, sprites:validate, effects:validate, qa:all e release. Podem usar nomes levemente diferentes se documentados e tiverem funcionalidade equivalente; prefira comandos uniformes e cross-platform.
- Use scripts PowerShell e/ou Node/Python portáveis, nomes descritivos e caminhos com espaço seguros. Detecte caminhos Blender, GPU, codecs e navegador. Ofereça recuperação e mensagens acionáveis. Fixe fontes e versões.
- Blender gera arquivos .blend editáveis, GLB runtime, previews e metadados, usando seed e configuração. A geração deve ser repetível, tolerante a cache, incremental e registrar hashes/toolchain. Não exigir abrir interface gráfica. Testes incluem reimportação, escala, pivô, triângulos, materiais, texturas e bounds. Evitar depender de recursos de render/blender que o glTF não exporta; validar no jogo real.
- Sprite runtime usa metadados reais de quadros, direções, durações, offsets, pivôs e animações disponíveis. Validar separadamente corpos bípedes, quadrúpedes e voadores. Fallbacks devem ser explícitos, escolhidos por tipo de animação e não fingir cobertura. Preservar pixel art com filtro apropriado, alpha, UV e direção.
- Visual QA exige inspeção humana/visual do agente em screenshots reais, incluindo frames de movimento e impacto. Quando a ferramenta de visualização não estiver disponível, relatar a limitação. Capturar em resoluções variadas, com fundo real/fixture e sem interface sobreposta indevidamente.
- Usar fixtures de câmera sintéticas e vídeos próprios/autorizados, com poses e situações definidas. Um navegador fake-media pode testar integração, mas não prova funcionamento de uma câmera real. Testes reais de webcam devem ser delimitados.
- Registrar baseline e metas iniciais em hardware real disponível. Alvo de V1: 60 FPS desejável em desktop e no mínimo 30 FPS sustentados em configuração suportada, com ajustes gráficos e medição honesta. Definir cenários e resolução; não inventar resultados. Medir separadamente tracking, renderização, memória, carregamento e tempo do turno.
- CI sem necessidade da webcam real; simulações, screenshots e casos automatizados estáveis, com artefatos de falhas. Separar suíte opcional dependente de hardware, não contar teste pulado como PASS. Testes de seed, relógio e rede controláveis para reprodutibilidade.
- Proteção de dados, validação nos limites, autenticação conforme necessidade, autorização de salas, rate limits, isolamento da engine, evitar segredos em logs e upload da câmera. Nenhuma publicação externa automática.

## 7. Gate de entrega

Uma entrega é considerada jogável apenas se um fluxo de partida completo iniciar, aceitar ações, resolver turnos, trocar/derrotar combatentes, terminar e permitir retorno ao menu, usando conteúdo real e sem exceções bloqueantes. No modo AR, perda de tracking não pode corromper a partida. Verificar comportamento sem câmera, permissão negada, erro de asset, desconexão e baixa capacidade gráfica.

Cada fase deve indicar mudanças implementadas, comandos executados, resultados reais e evidências, limitações e qual atividade segue. Nunca declarar PASS por build isolado, interface que parece pronta ou arquivo existente. Um requisito de hardware inacessível fica NOT_RUN/BLOCKED, com reprodução física documentada. Trabalhe nas fases independentes enquanto possível.
