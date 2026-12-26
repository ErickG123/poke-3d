# Fase 11 — QA integrada e release V1 desktop + webcam

Leia BASE-COMUM.md. Esta fase é um gate de release. Faça auditoria de escopo, reproduza falhas, corrija e revalide tudo já implementado.

## Escopo obrigatório de V1

Seis criaturas originais completas, 16 movimentos reais, três arenas geradas e visualmente verificadas, equipes de 1–3, batalha contra bot e local, motor determinístico, interface de ações, troca/derrota e término, 3D desktop, AR com marcador e fallback, Studio fundamental, scripts de assets e documentação. Multiplayer remoto e mobile ficam para fases seguintes.

## Plano de execução

- Preparar ambiente limpo, instalar por lockfile, bootstrap completo, geração/validação de assets, lint, typecheck, build de produção, unitário, integração, testes de regras, simulações longas, Playwright Chromium e regressão visual.
- Executar fluxos completos com seeds e equipes variadas, inclusive status, troca obrigatória, fim de batalha e modos de visualização. Testar permissão de câmera negada, marcador perdido, recuperação, cleanup, asset indisponível, navegação e reload.
- Inspecionar screenshots de menu, equipe, arenas, batalha, efeitos, vitória, derrota, AR com fixture, Studio e configurações. Capturar sequências visualmente relevantes, comparar com art direction e corrigir problemas. Testar escalas e enquadramento, transparência e ordenação.
- Medir FPS/frame time, draw calls, memória e carregamento em cenários documentados. Testar 20 ou mais partidas consecutivas (automation/simulation), troca de arenas e câmera sem vazamento evidente. Não extrapolar resultados de VM para notebook real.
- Se webcam física estiver acessível, fazer teste real de referência física, com consentimento, verificando estabilidade, orientação, movimento, perda e retomada. Se não, deixar verificação física em NOT_RUN/BLOCKED com roteiro simples e distinguir classificação do release.

## Evidências e aceite

Crie relatório V1 com matriz requisito/teste, lista de comandos e resultados, ambiente, versões, seeds, screenshots, defeitos descobertos/corrigidos, limitações e métricas. Classifique READY quando os requisitos e testes físicos aplicáveis passarem; PLAYABLE_WITH_LIMITATIONS quando houver limitação explicitamente justificada que não impede combate básico; BLOCKED quando não houver fluxo jogável. Gere build local e instruções testadas. Não chame câmera simulada de validação real.

Não avançar encobrindo defeitos bloqueantes da experiência central. Se uma dependência de hardware externa estiver indisponível mas o modo desktop estiver funcional, entregue V1 com limitação declarada e avance no que for independente.
