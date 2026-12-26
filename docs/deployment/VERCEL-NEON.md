# Vercel e Neon

## Preparação local

Use Node.js 24 e npm 11 na raiz do monorepo.

```powershell
npm ci
npm run build:vercel
```

O build gera `dist/web`. A configuração `vercel.json` identifica Vite, instala pelo lockfile e mantém funções em `api/`. O servidor desktop continua disponível com `npm run dev:full`.

Para testar a arquitetura cloud localmente, use um PostgreSQL descartável e configure as variáveis apenas no processo.

```powershell
$env:DATABASE_ENV = "test"
$env:DATABASE_MIGRATION_URL = "<URL direta do banco de teste>"
$env:DATABASE_URL = "<URL do mesmo banco de teste>"
npm run db:migrate -- test
npm run qa:db
npm run build:vercel
npm run qa:deploy
```

Os dois scripts de QA exigem banco em localhost marcado como test. `qa:deploy` inicia dois processos locais e abre Chromium. Para desenvolvimento com hot reload, execute `npm run server:cloud` e `npm run dev:cloud` em terminais separados. A API local responde em 127.0.0.1:3002.

## Configuração remota

1. Crie ou selecione o projeto Vercel existente com acesso autorizado. Use a raiz do repositório e o preset Vite. Habilite Fluid compute.
2. Na integração Neon, selecione o projeto e a região próxima à região de execução da Vercel. A criação de recursos e branches exige autorização do responsável.
3. Configure `DATABASE_URL` como URL pooled do ambiente. Configure `DATABASE_MIGRATION_URL` com a conexão direta somente no ambiente controlado de migrations. Nunca use prefixo VITE_.
4. Separe Development, Preview e Production. Use branches Neon independentes e dados sanitizados para previews. Confira o identificador do branch pai antes de conectar uma cópia.
5. Configure `DATABASE_ENV` com `development`, `preview` ou `production` conforme o destino. O script recusa ambiente divergente do histórico existente.
6. Execute `npm run db:migrate -- preview` ou o ambiente correspondente em uma etapa controlada antes da versão nova. O lock transacional serializa migrations e verifica checksums. A aplicação nunca executa migrations ao receber uma requisição.
7. Somente após autorização de publicação, crie o preview e verifique `/api/ready`, duas sessões, reconexão, ranking e câmera em HTTPS. Produção exige autorização específica. Configure o domínio e certificado pelo painel da Vercel.

Use Secrets/Environment Variables no painel ou no executor seguro de migrations. Não envie credenciais por chat, Git, logs ou bundle. A credencial runtime precisa de USAGE no schema, SELECT nas tabelas e apenas dos privilégios de escrita usados pelas rotas. A credencial de migration é proprietária do schema. Restrinja a exposição de `schema_migrations` e não conceda DDL ao runtime.

## Persistência e recuperação

O pool usa até três conexões por instância, timeout de conexão de cinco segundos e timeout de consulta de oito segundos. O pooler Neon atende transações com conexão dedicada durante o `BEGIN`/`COMMIT`. Não há LISTEN/NOTIFY. A região efetiva e a latência cloud ainda precisam ser medidas.

Os deadlines são absolutos. Leituras e comandos aplicam o timeout sob lock. Sem clientes conectados, a sala é finalizada na próxima leitura ou comando. Não há cron obrigatório. Uma partida com ambos ausentes termina em empate. Conexões WebSocket duram até 45 segundos na aplicação e são renovadas. O fallback HTTP reduz a frequência em abas ocultas.

Para incidentes, consulte `/api/ready`, erros e métricas de conexões no provedor. Confira a região, URL pooled, migrations e limites de compute. Os endpoints retornam erros genéricos sem SQL ou credenciais. Se houver indisponibilidade, o modo local continua disponível.

Antes de alterações de schema, verifique backup e janela de recuperação do Neon. Prefira migrations expand/contract compatíveis com a versão anterior. Para rollback de aplicação, restaure o deployment anterior compatível. Para recuperação de dados, crie branch a partir do ponto de restauração autorizado, valide contagens e hashes e só então altere a conexão com aprovação. Não execute reset em produção.

## Migração opcional do SQLite

```powershell
npm run db:import-sqlite -- caminho/arena.sqlite origem-local
npm run db:import-sqlite -- caminho/arena.sqlite origem-local --apply
```

O primeiro comando é somente leitura. O segundo exige credencial direta e ambiente não produtivo. Perfis são convertidos com IDs determinísticos e tokens hash existentes. Partidas, torneios e snapshots históricos são arquivados com identidade e SHA-256, preservando o SQLite original. A importação verifica contagens e conteúdo e recusa conflitos. Salas ativas arquivadas não são retomadas automaticamente no cloud. Para produção, planeje uma migração revisada e autorizada.

## Conteúdo e segurança

Assets runtime são verificados por `content/runtime-assets.json`. Após gerar e revisar recursos próprios, atualize o inventário explicitamente com `node tools/runtime-assets.mjs --write`. O build recusa arquivos públicos extras e hashes divergentes. Catálogos local-only e diretórios de jobs não entram no deploy.

Para incluir outro catálogo redistribuível, revise a autorização e os arquivos do pacote. Adicione seu diretório sob `content/` à lista `content/cloud-catalogs.json` e às exceções explícitas de `.gitignore` e `.vercelignore`. Execute `npm run catalogs:cloud:prepare` e revise o índice gerado. O build valida o índice e os hashes. Pacotes locais privados permanecem fora dessas listas.

O acesso usa tokens aleatórios de 256 bits guardados como hash no banco. O navegador conserva o token localmente. O código da sala permite espectador autenticado, conforme o modo local. Rating considera partidas individuais originais com equipes de três e perfis distintos. Limites por perfil e criação de perfil são persistidos. Recomenda-se firewall do provedor e uma política de contas verificadas antes de competição pública.

Para manutenção, remova janelas de rate limit expiradas em tarefa administrativa controlada. Defina retenção de salas, eventos, recibos e arquivos históricos antes de abrir o serviço ao público.
