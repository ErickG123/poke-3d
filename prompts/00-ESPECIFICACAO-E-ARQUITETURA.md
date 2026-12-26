# Fase 00 — especificação executável e arquitetura

Leia BASE-COMUM.md. Entregue a fundação SDD e inicie o projeto sem criar implementação fictícia.

## Objetivos

- Inventariar repositório, ferramentas, sistema operacional, aceleração gráfica disponível, Blender, Node, Python, Git, Chromium e disponibilidade de câmera. Não acessar câmera sem consentimento.
- Criar documento de visão, escopo por release V0.1/V0.2/V1/V2/V3/V4, mapa de experiências e limites. Documentar desktop 3D, AR com marcador, composição manual, câmera simulada, bot, local, online, espectador, exploração, mobile e Studio.
- Estabelecer regras originais de combate. Definir entidades CreatureDefinition, CreatureInstance, MoveDefinition, Team, BattleFormat, BattleState, PlayerChoice, BattleEvent, Snapshot, Replay e contratos de conteúdo. Formalizar ordem do turno, prioridades e empates, fórmula de dano, RNG, tipos e multiplicadores, consumo de recursos, status, trocas, vitória, empate e desistência. Estabelecer versões de regras e estratégia de compatibilidade.
- Definir estilo visual próprio. Pixel art legível, cenário 3D low-poly com formas marcantes, paleta coerente por bioma, iluminação, contraste, sombras de contato, HUD adaptável. Criar art direction.md com referências conceituais e regras, evitando copiar personagens ou interface existentes.
- Definir seis arquétipos iniciais originais: criatura terrestre bípede, quadrúpede ágil, voadora, aquática/anfíbia, mineral robusta e criatura de energia/vegetal, com silhuetas distintas e nomes próprios a serem definidos no catálogo. Especificar 16 movimentos distribuídos, no mínimo quatro por criatura, compartilháveis. Definir três arenas originais com biomas diferentes, áreas de combate livres e orçamento técnico.
- Planejar sprites em oito direções como alvo, com cobertura por ação (idle, deslocamento, ataque, conjuração, hit, derrota, vitória). Definir alternativas explícitas com justificativa para situações em que oito direções não sejam necessárias ou possíveis. Regular escala e ponto de contato.
- Elaborar ADRs de escolha do monorepo, dependências, renderização, tracking, formatos de assets, persistência, privacidade, multiplayer, toolchain Blender e pipeline. Verificar documentação oficial atual para verificar viabilidade, sem inventar versões.
- Definir modelo de ameaça, orçamento inicial de performance e plano de testes com critérios mensuráveis, incluindo cenários de câmera. Mapear riscos artísticos, integração de AR, hardware, VFX, licenças e latência.

## Entregáveis

Crie README.md, AGENTS.md, roadmap, state, matriz de rastreabilidade, glossário, diagramas e especificações por domínio. Liste scripts a implementar nas respectivas fases e dependências entre elas. Aponte riscos abertos e o teste de conceito necessário para resolvê-los. Defina o contrato de nomenclatura, coordenadas (unidade, eixos, orientação), IDs estáveis e versionamento de conteúdo.

## Aceitação

- Cada requisito principal tem ID, fase, critério observável e teste futuro vinculado.
- A arquitetura separa apresentação, regras, rastreamento e geração.
- O plano não depende de compra de headset, celular ou modelagem manual.
- O catálogo inicial e as arenas têm critérios artísticos verificáveis.
- Os documentos são concisos o suficiente para serem mantidos durante a execução.

Registre estado real e avance para a fase 01.
