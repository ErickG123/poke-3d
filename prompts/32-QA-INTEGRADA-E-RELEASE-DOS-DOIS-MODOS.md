# Fase 32 — QA integrada e release dos dois modos
Leia BASE-COMUM.md. Audite toda a implementação, corrija problemas e entregue uma versão local jogável. Não confundir infraestrutura para pacotes com instalação real de um pacote específico.
Auditoria
- Confirmar inventário original preservado e conteúdos adicionais, versões, manifests, autorização, créditos, caminhos, arquivos fontes e derivados. Verificar ausência de conteúdo copiado indevidamente e música protegida.
- Verificar menu/Team Builder/engine/renderer/AR/bot/local/online/duplas/replays/torneios/Studio/exploração. Compare funcionalidades com os gates existentes e registre capacidades reais de cada catálogo. Não fechar fases 22/23 que tenham critérios pendentes.
- Executar instalação limpa por lockfile, geração/validação de assets próprios, lint, typecheck, build de produção, testes unitários, integração, E2E e AR fixtures. Usar scripts reais encontrados (por exemplo npm run release, test:e2e, test:ar quando existentes). Confirmar que release é local.
- Testar casos de pacote não instalado, pacote inválido, importação parcial, conflito de IDs, versão incompatível, rollback, atualização, catálogo original sem o segundo pacote e replays antigos.
Fluxos ponta a ponta
1. Modo original: abrir, montar equipes, jogar arenas 3D e AR, bot/local, troca, vitória/derrota, retorno ao menu. Validar catálogo, imagens e dados originais.
2. Instalar pacote autorizado local (ou pacote de teste original quando ausente), validar, promover e selecionar pelo menu.
3. Montar duas equipes, jogar batalha real contra bot e local, usar movimentos suportados, trocar, encerrar e repetir.
4. Multiplayer da mesma versão, dois clientes e espectador, reconexão, replay, formatos habilitados. Rejeitar catálogo/versão diferente sem vazar dados.
5. Testar segundo catálogo em todos os cenários compatíveis, efeitos, exploração e AR por fixture. Teste físico de webcam se disponível e autorizado.
6. Trocar entre catálogos sem misturar dados, reiniciar app, confirmar saves, referências e versionamento.
7. Reexecutar etapas cobertas anteriormente e investigar regressões.
Performance e evidência
Capturar e inspecionar screenshots reais de menu, seletor de catálogo, Team Builder, batalha, efeitos, AR e Studio. Comparar resultados entre catálogos, corrigir escala, direção, pivô, iluminação, UI, sprite e VFX. Medir frame time, memória, carregamento, FPS e tracking separadamente. Fazer testes prolongados e documentação de limitações.
Release
Criar relatório docs/quality/MULTI-CATALOG-RELEASE.md e atualizar ROADMAP, REQUIREMENTS, STATE, docs/assets, créditos e instruções do usuário. Tabela: catálogo, versão, total autorizado presente, instalado, validado, jogável, pendente, regras e modos habilitados, testes e evidências. Classificar modo original, segundo catálogo de teste e pacote Pokémon específico separadamente.
- READY somente quando critérios do modo correspondente passaram.
- PLAYABLE_WITH_LIMITATIONS se jogo funciona mas há limitações reais documentadas.
- BLOCKED/NOT_RUN quando falta pacote autorizado ou hardware para aquele teste. Não declarar que o pacote Pokémon está jogável se nenhum recurso autorizado correspondente foi instalado e usado em partidas.
Entregar build local, instruções de execução testadas e comando de instalação de pacote. A única ação restante para um pacote dependente de conteúdo, se não presente, deve ser disponibilizar a pasta autorizada. O Codex executa os passos de importação e validação e não exige modelagem manual. Persista até resolver falhas corrigíveis.
