# Fase 21 — consolidação do produto e release final

Leia BASE-COMUM.md. Faça uma auditoria completa de tudo pretendido e entregue o melhor resultado jogável demonstrável. Não limite esta fase a documentação.

## Auditoria e correção

- Leia roadmap, matriz de requisitos, relatórios prévios, ADR, docs de assets, AGENTS.md e estado do código. Verifique cada entrega V1–V4: catálogo original, pipeline Blender, sprites, arenas, VFX, motor, UI, equipes, bot, local, webcam AR, Studio, online, replays, espectadores, duplas, dioramas, mobile compatível, editor, torneios e ranking.
- Compare a especificação com a implementação real. Inspecione rotas, APIs e fixtures. Remova funcionalidades anunciadas como prontas quando não implementadas ou implemente-as; sinalize recursos experimentais e limites. Não ocultar falhas atrás de mocks.
- Instalação limpa, build, migração SQLite, geração de todos os assets, validação de manifesto, testes unitários/contratos/integração, Vitest, Playwright, regressão visual, performance e security checks. Testar execução de build de produção local, não somente dev.
- Execute fluxos ponta a ponta:
  1. Criar equipes, batalhar contra bot, trocar/derrotar/ganhar/perder.
  2. Batalhar localmente com escolhas privadas por UI.
  3. Jogar via AR marker com fixture, perder/recuperar tracking, alternar 3D.
  4. Multiplayer dois navegadores, reconexão e espectador.
  5. Duplas e equipes de seis com alvos corretos.
  6. Gravar e reproduzir replay com seek.
  7. Explorar diorama e mudar escala/perspectiva.
  8. Gerar arena, importar e validar no Studio, batalhar nela.
  9. Alterar efeito, reexecutar e validar.
  10. Iniciar torneio, finalizar partidas e verificar ranking.
  11. Testar mobile e WebXR quando hardware/capacidade existirem; fallback em demais casos.
- Teste físico de webcam integrada com referência física quando disponível/permitido; registrar imagens apenas autorizadas. Se não estiver disponível, distinguir testes restantes e orientar execução real. Não declarar validação física a partir de fixture.
- Capturar e revisar screenshots de todas as telas, arenas, dioramas, ataques representativos, casos de quatro criaturas, AR, UI pequena e estados de erro. Corrigir os defeitos encontrados e repetir a suíte pertinente.
- Verificar licenças e créditos, fontes originais, ausência de música protegida e de recursos extraídos, nenhum segredo ou mídia de câmera embutidos nos builds. Preservar capacidade de regenerar assets.
- Consolidar scripts cross-platform, documentação, FAQ de câmera/Blender/rede, requisitos de hardware, instruções para contribuir e retomar, pipeline CI e artefato local pronto.

## Relatório final

Crie RELEASE-REPORT.md com resumo executivo, versão/marcos, funcionalidades concluídas e pendentes, critérios PASS/FAIL/BLOCKED/NOT_RUN, comandos e resultados reais, testes por categoria, screenshots e métricas, hardware, limitações de AR e qualidade, fontes e créditos, regressões corrigidas, instruções para rodar e release checklist. Classifique READY, PLAYABLE_WITH_LIMITATIONS ou BLOCKED com justificativa por release. Não chame projeto completo se faltar requisito obrigatório.

Produza build local e pacote técnico quando aplicável. Não publique externamente sem autorização. Se houver falha corrigível, persista até corrigir. Se houver bloqueio real externo, entregue as partes funcionais, registre a reprodução e a mínima ação necessária para completar o teste. Encerre com uma descrição verificável do produto jogável e dos artefatos disponíveis.
