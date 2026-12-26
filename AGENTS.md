# Arena Rift XR

Jogo 2.5D de batalha por turnos com AR local. Versão 0.1.0 em consolidação. Consulte [estado](docs/implementation/STATE.md) e [roteiro](docs/implementation/ROADMAP.md) para gates.

## Trabalho

- Confira git status e preserve alterações existentes. Antes de editar, leia o AGENTS.md da árvore afetada, mesmo quando iniciado na raiz.
- Consulte a especificação e os critérios relevantes. Para alterações pequenas, leia apenas o necessário.
- Domínio puro em packages; UI e transporte consomem contratos. O servidor decide resultados. Mantenha direção de dependências em [dependencies.json](docs/architecture/dependencies.json).
- Edite geradores e configurações canônicas para assets. Preserve seeds, proveniência e compatibilidade de replays.
- Valide entradas e caminhos. Câmera permanece local e tracks devem ser encerradas. Não publique, faça commit ou push sem autorização.
- No cloud, PostgreSQL é a autoridade online. Preserve idempotência, projeções privadas e transações. Migrations são explícitas e nunca executam em requisições.
- Não inclua segredos, catálogos locais privados ou jobs administrativos no build Vercel. Consulte o runbook em docs/deployment.
- Execute verificações proporcionais e registre evidências e limites reais. Hardware não testado permanece NOT_RUN.

## Comandos

Node 24 e npm 11. `npm ci`, `npm run dev:full`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. `npm run qa:all` reúne verificações locais. `npm run test:e2e` requer Chromium. `npm run test:ar` requer Chromium e FFmpeg. `npm run asset:generate` requer Blender; `npm run sprites:generate` requer Chromium. `npm run release` gera ZIP local.

## Navegação

- apps/web é a interface, apps/server é o servidor e apps/studio compõe o Studio.
- packages contém domínio, renderização e contratos. tools contém geração e validação.
- [Mapa de módulos](docs/architecture/MODULE-MAP.md) descreve responsabilidades.
- [Índice de orientação](.agents/README.md) encaminha às regras e skills conforme a tarefa.
- Para mudanças de contrato, consulte docs/specifications e registre decisões em docs/architecture. Para retomada, consulte docs/implementation e evidências em docs/quality.
