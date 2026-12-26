# Fase 14 — expansão de equipes, duplas e regras

Leia BASE-COMUM.md. Evolua o motor com formatos versionados, mantendo V1 compatível.

## Implementação

- Expandir equipes para até seis criaturas conforme formato. Suportar singles e doubles com dois slots ativos por jogador. Configurar quantidades mínimas/máximas, níveis/estatísticas e restrições do formato a partir de dados.
- Adicionar target model para aliado, adversário, múltiplos alvos, campo e self. Validar distância/adjacência quando regra própria usar isso. Resolver prioridade e ordem com múltiplas ações; tratar alvo derrotado antes de agir, alvo que troca, redirecionamento permitido, efeitos em área, efeitos simultâneos e troca múltipla.
- Definir e ampliar habilidades, itens, clima/terreno e interações de status originais de forma explícita. Limitar loops de reação e eventos; documentar ordem de gatilhos. Adicionar casos de empate e condições de vitória em duplas.
- Atualizar schema de estado e eventos, compatibilidade, migração de catálogo/replays e formatação pública de snapshots. Se regra mudou, manter versionamento e documentar acesso a replays antigos.
- Atualizar Team Builder, HUD, seleção de ação de cada ativo, alvo, confirmação, troca, slots de arena e VFX. Criar quatro sockets com separação visual, animações multi-target e enquadramento adequado. No AR ajustar escala sem sobreposição, sem confundir poses com estado real.
- Bots para duplas, multiplayer e espectador usam os mesmos contratos. Acrescentar formatId explícito em sala e replay.

## Testes e aceite

- Testar singles antigos sem regressão, equipes de até seis, duplas completas local/bot e online, seleção inválida de alvos, troca simultânea, empate, efeito de área e habilidade encadeada.
- Simular partidas longas em ambos formatos com seeds, limites de eventos e invariantes. Teste de transporte de eventos e replays.
- Capturar visual de quatro criaturas, câmera dinâmica, efeitos simultâneos e HUD em desktop e AR simulado. Corrigir clipping, oclusão e legibilidade.
- Listar regras efetivamente entregues por formato. Marcar futuros extras fora do escopo com justificativa, sem vendê-los como completos.
