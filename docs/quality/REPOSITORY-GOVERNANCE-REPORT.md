# Governança do repositório

## Inventário

O Git está na raiz do projeto. O trabalho local anterior foi preservado. Há três aplicações e dez pacotes. [Mapa de módulos](../architecture/MODULE-MAP.md) descreve responsabilidades e [dependências](../architecture/dependencies.json) registra as arestas permitidas.

TypeScript strict, ESLint, Prettier, Vite, Vitest e Playwright já estavam configurados. O lockfile fixa dependências. O CI usa Node 24. Não foi encontrado Docker. SQLite é fornecido pelo Node e usa migração inicial versionada. Blender Python está em tools/blender e os demais geradores em tools.

## Instruções

- AGENTS.md raiz encaminha à documentação relevante.
- apps e packages têm AGENTS.md por responsabilidade. tools e tests têm orientação própria.
- .agents/README.md indexa nove referências, sete skills e seis templates.
- .agents/rules contém referências consultadas sob demanda. .agents/skills contém fluxos descobertos pelo Codex.

O arquivo raiz anterior exigia leitura ampla e não descrevia fronteiras. As regras comuns foram consolidadas na raiz. Detalhes de domínio ficaram nas árvores locais. Nenhum override global foi alterado.

## Descoberta

Codex CLI 0.177.4 foi verificado com `codex debug prompt-input`. `tools/check-codex-discovery.ps1` confirmou raiz, escopo e nome da skill em raiz, web, servidor, motor, tools e AR. O log está em artifacts/qa/codex-discovery.log. Isso verifica a entrada de prompt gerada, sem executar uma nova inferência de modelo.

Após formatação, a raiz ocupa 1.967 bytes e a maior cadeia verificada ocupa 2.241 bytes. O limite padrão documentado é 32 KiB. O Codex carrega no início da sessão a cadeia até o diretório atual. Ao editar outra árvore, leia seu arquivo local. Referências em .agents/rules não são carregadas automaticamente.

Fontes oficiais consultadas

- [Instruções Codex](https://developers.openai.com/codex/guides/agents-md)
- [Skills Codex](https://developers.openai.com/codex/skills)
- [Orientação sobre contexto](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)

## Automação

`npm run check:architecture` verifica arestas, entradas públicas e ciclos entre workspaces. Os imports relativos legados para entradas públicas continuam aceitos. Testes em tests/governance.test.ts exercitam ciclos e acesso interno inválido.

`npm run check:governance` verifica front matter, nomes, links, scripts e tamanho das cadeias. `npm run test:workspace -- ar-tracking` executa a suíte pertinente. `npm run format:check` verifica formatação. Os checks fazem parte de qa:all e do CI.

## Baseline e comparação

O baseline de release, navegador e AR sintético passou antes das mudanças. Logs em artifacts/qa/phase22-baseline-*. A validação posterior inclui testes de recuperação, replay de duplas, cobertura de movimentos e verificações de governança. Resultados finais constam em docs/quality/RELEASE-REPORT.md.

## Riscos e próximos trabalhos

Há acoplamento em apps/web/src/main.tsx e apps/server/src/index.ts. A separação de casos de uso e persistência deve ocorrer incrementalmente. Imports relativos entre workspaces permanecem numerosos. O verificador cobre ciclos entre workspaces, sem provar ausência de ciclos internos de arquivos. Hardening competitivo e migrações futuras seguem pendentes.
