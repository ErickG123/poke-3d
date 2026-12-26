# Fase 08 — efeitos de ataques, animações e apresentação

Leia BASE-COMUM.md. Implemente efeitos originais para todos os movimentos do catálogo V1, integrados a eventos reais de batalha.

## Motor de apresentação

- Separar BattleEvent e PresentationCue. Construir timeline de preparação, animação, emissão, viagem, impacto, reação, efeitos residuais e retorno ao idle. Resolver concorrência/ordenação em ações múltiplas, trocas e derrota. Cada evento processado uma vez; snapshot/skip/replay cancela e libera efeitos sem alterar domínio.
- Criar definições de VFX com effectId, versão, duração, sockets de origem e alvo, fases, curva, partículas, parâmetros, material, iluminação, impacto, câmera, reação, som e presets de qualidade. Validar referências e limites.
- Criar famílias de efeito originais: chamas/brasas, água/jato, eletricidade/arcos, gelo/cristais, vegetação/folhas, terra/poeira, energia, impacto físico, cura e defesa. Mapear visual específico dos 16 ataques, inclusive ações sem dano. Variar cor, trajetória, tamanho, tempo e impacto para distinguir golpes. Não usar símbolos, padrões ou efeitos reconhecíveis copiados de jogos existentes.
- Implementar projectiles, beams, ribbons, bursts, partículas com pooling, hit flash controlado, decals/efeitos no solo, trails e weather cues. Origens devem respeitar anatomia/pose da criatura e escala do cenário. Em miss, apresentar trajetória/feedback coerente; dano não é aplicado na visualização de acerto se engine informou miss.
- Implementar animação do HUD e HP, texto/log de combate, feedback de confirmação, opção de velocidade, skip, reduced motion e desligamento de flashes intensos. No modo AR preservar correspondência espacial; evitar câmera virtual cinematográfica que simule movimentar webcam. Câmera cinematográfica somente em modo 3D apropriado.
- Som: pipeline de SFX originais, procedurais ou autorizados, volume por categoria, mute, carregamento e cleanup. Não usar trilhas ou sons de jogos existentes. Trilha musical original opcional se produção autorizada/disponível; jogo não depende disso.

## Attack FX Lab

Editor de parâmetros validado, preview com dois alvos, seleção de criatura/arena, casos hit/miss/critical/status/target derrotado, render step, slow motion, métricas e export/import de preset. A CLI effects:validate executa checks de catálogo e recursos. Configurações próprias versionadas e sem eval.

## Testes e aceite

- Cobertura dos 16 moves por execução de efeitos reais, screenshots em início/impacto/fim e gravações curtas quando possível.
- Inspeção visual com criaturas de anatomias diferentes e várias arenas; corrigir origem desalinhada, efeitos atravessando chão, escala desproporcional, sprite oculto, flicker ou frame congelado.
- Testes de carga com sequências, troca de cena, skip/mode change e limpeza de memória.
- Testar evento repetido, ação que falha e desconexão durante animação. HP da UI termina igual ao snapshot.
- Documentar restrições AR, performance e áudio efetivamente disponível.
