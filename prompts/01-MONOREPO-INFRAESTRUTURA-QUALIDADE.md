# Fase 01 — monorepo, infraestrutura e qualidade

Leia BASE-COMUM.md e os documentos da fase 00. Implemente a estrutura real, com ferramentas padronizadas e ciclo local simples.

## Implementação

- Criar workspaces TypeScript strict, configuração TS compartilhada, referências e limites de dependência. Organizar por feature. Estabelecer apps/web, apps/server, apps/studio e os packages previstos. Evitar pacotes placeholder publicados como funcionais; criar cada pacote quando houver contrato útil.
- Escolher runtime Node LTS e gerenciador suportados após documentação. Fixar versões em configuração e lockfile. Definir scripts de bootstrap, dev, dev:full, lint, format, typecheck, build, test, test:e2e, qa:all e comandos por pacote.
- Criar frontend base original, minimalista e responsivo com rotas de menu, arena, equipe, Studio e diagnóstico. Implementar estados reais de carregamento e erros. Entradas a recursos futuros podem ser claramente desativadas ou identificadas como não implementadas. Não criar falsa jogabilidade.
- Configurar servidor HTTP local com health, readiness, contratos Zod, log estruturado, correlation IDs, tratamento de erros e configuração por ambiente. Documentar portas e CORS local. Criar persistência SQLite com migrações versionadas quando necessária. Configuração simples e segura.
- Configurar Vitest, Playwright + Chromium, testes de integração e screenshots em falha. Criar scripts Windows/Powershell ou wrappers Node portáveis, inclusive caminhos com espaço. Configurar ESLint, Prettier, Husky, Commitlint, CI e política de conventional commits.
- Configurar Docker opcional para ambientes reproduzíveis. A execução de desenvolvimento normal deve funcionar fora de Docker, especialmente Blender e câmera.
- Criar manifesto de build, captura de versões, logs de comandos e diretórios de artefatos. Configurar gitignore e estratégia de cache, incluindo arquivos grandes, assets fontes e gerados. Não excluir dados do usuário nem gravar segredos.

## Testes e aceite

- Instalação limpa, lint, typecheck, testes e build efetivamente executados.
- Playwright abre o produto em desktop e viewport móvel, navega entre rotas implementadas e verifica ausência de erro de console bloqueante.
- Health endpoint válido; erro e payload inválido exercitados em teste.
- Documentação permite inicializar o repo com poucos comandos no Windows. Confirmar que o comando de dev não depende de sessão admin.
- CI usa lockfile, cache controlado e artefatos; nenhum upload não autorizado e nenhuma dependência de câmera real para testes básicos.

Arquive logs reais e atualize estado antes da fase 02.
