# Base comum — expansão de conteúdo sem regressão

1. Requisitos permanentes

- Manter todas as definições e assets originais existentes, seus IDs e saves. Não sobrescrever arquivos ou migrar dados reais de forma destrutiva.
- Criar uma distinção entre universo/catálogo de conteúdo, formato de batalha, apresentação (3D, AR, composição manual, exploração) e modalidade (local, bot, online, duplas, torneio, replay). Compartilhar o mesmo motor de batalha e renderer sempre que possível.
- O novo catálogo será baseado em conteúdo autorizado instalado localmente. Nome, identidades, arte, movimentos e metadados específicos de um pacote devem vir dos arquivos autorizados. Não reproduzir designs, código, arte, interfaces, sons ou níveis de jogos existentes. Não raspar PokéBonk, não extrair ROMs e não baixar pacotes não autorizados. É possível oferecer compatibilidade de formato com metadados de sprites direcionais e dados fornecidos pelo responsável. A interface e os cenários permanecem próprios.
- A licença de código de uma biblioteca ou uma autorização para uma contribuição visual não concede automaticamente direitos sobre personagens, música ou outros assets. Registrar origem, autorização, créditos, restrições de uso e distribuição de cada recurso. Não alegar autorização por ausência de evidência.
- Conteúdo original permanece jogável offline após bootstrap. O modo externo só se torna jogável ao instalar e validar dados suficientes. O programa deve oferecer um estado claro de instalação/indisponibilidade e manter o modo original plenamente acessível. Não usar criaturas fictícias com rótulo de personagens existentes.

2. Arquitetura
   O monorepo existente tem TypeScript strict, React, Vite, Three.js, Node/WebSocket/SQLite, Blender Python e testes Vitest/Playwright. Confirme estrutura real antes de editar. Respeite AGENTS.md, .agents, SDD, contratos e decisões de arquitetura. Preferir evolução do catálogo existente a um segundo motor ou sistema paralelo.

ModeId, CatalogId, PackageId, PackageVersion, RulesetVersion, CreatureRef e MoveRef são conceitos a representar por contratos reais e IDs estáveis; adapte nomes ao padrão do código. Uma partida fixa versão do catálogo e do ruleset em seu início. Preservar projeções privadas, RNG determinístico e idempotência. Não permitir mistura acidental de universos, manipulação de escolhas ou substituição de resultado por efeitos gráficos. A modalidade mista, se desejada no futuro, será um formato explicitamente configurado e testado; não faz parte deste pacote. 3. Processo de conteúdo
Não exigir modelagem manual. Automatizar importação, organização, parsing de metadados, normalização de spritesheets, pivôs, direções, tempos por frame, atlas, retratos autorizados, variantes, scale, shadow, sockets, preview e validação. Suportar formatos genéricos com PNG/GLB e JSON/XML seguro; usar dados presentes no arquivo original ou manifesto, não deduzir frames arbitrariamente. Preservar arquivos fonte autorizados e gerar derivados declarados. Cenários, VFX e SFX próprios do projeto são reutilizados e aprimorados; trilha musical própria ou autorizada apenas, sem reprodução de músicas existentes. 4. QA e evidência

- Executar baseline e regressão do modo original em todas as fases.
- Validar catálogo, IDs, referências, metadados, licenças, hashes, cobertura dos movimentos e estados de erro. Testar segurança de importação.
- Testar batalha real do início ao fim, seleção de equipe, bot, local, online, troca, vitória/derrota e replay; multiplayer só aceita pacote compatível e autorização de acesso.
- Capturar screenshots de gameplay e de assets, inspecionar visualmente, corrigir defeitos. Verificar anatomia, orientação, escala, pivô, transparência, sombras, animação e impacto em ambiente real do jogo.
- Usar WebXR somente quando suportado. Webcam de notebook é prioridade. Testar fixtures AR, e marcar validação física separadamente quando não executada.
- Comprovar cada gate com evidências reais. Classificar PASS, FAIL, BLOCKED ou NOT_RUN; jamais contar assets inexistentes, mocks ou testes pulados como sucesso.
- Não publicar serviços, enviar assets a terceiros, fazer push ou alterar configurações globais sem autorização.

5. Continuidade
   Atualizar especificações, arquitetura, docs/assets, matriz requisito-teste, AGENTS.md locais apenas quando regras duráveis mudarem, ROADMAP, REQUIREMENTS, STATE e relatórios docs/quality. Registrar comandos disponíveis e saídas, problemas corrigidos, hardware, cobertura e pendências.

Se o agente não tiver acesso a pacote autorizado, termine toda a infraestrutura com pacote de teste original real. Informe ação mínima para instalar conteúdo autorizado e não deixe essa dependência bloquear os outros passos. A classificação da plataforma pode ser jogável enquanto a experiência com o pacote específico permanece indisponível.
