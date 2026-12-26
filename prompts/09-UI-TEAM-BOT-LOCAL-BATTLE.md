# Fase 09 — interface, equipes, bot e batalha local

Leia BASE-COMUM.md. Entregue um jogo local jogável com interface original e fluida.

## Experiência do jogador

- Tela inicial com Jogar, Equipes, Exploração (quando disponível), Studio, Configurações e Créditos; estado de funcionalidades futuras claro. Definir estilo original com composição forte, boa tipografia, espaço para arena e navegação consistente.
- Construtor de equipes com seis criaturas, busca/filtros por tipo, detalhes, retrato, atributos, movimentos disponíveis, seleção de quatro movimentos e validação visual. Suportar salvar, editar, duplicar, remover com confirmação quando destrutivo e importar/exportar definições autorizadas. SQLite ou armazenamento local conforme decisão; versionar e validar dados.
- Tela de entrada de batalha com formato V1, escolha de arena e equipe, modo contra computador ou local. Selecionar visualização 3D/AR. Explicar permissão de webcam no momento necessário, manter fallback.
- HUD responsivo com HP/status, nome, turno, equipe restante, painel de quatro ações, troca, itens quando permitido e histórico. Tooltips acessíveis com tipo, custo, chance e descrição. Ações indisponíveis explicadas. Confirmação da escolha, indicador de espera, animação de resolução, feedback de vitória/derrota, opção de revanche. Sem scroll horizontal inesperado.
- Modo local com passagem de vez e ocultação de escolhas até ambos confirmarem; reconhecer que um único monitor não garante privacidade física. Bot usa a mesma API de ações. Definir dificuldade simples com seed, escolhe apenas ações válidas, avalia dano, tipos, status, troca e risco sem ler informação privada indevida. Testar com ações randomizadas e estratégia heurística.
- Configurações de áudio, câmera, qualidade, velocidade de animação, idioma, controles e reduced motion; persistência e defaults. Teclado e mouse; hotkeys não interferem em inputs.
- Fluxo sem webcam disponível e alternância sem reinício da partida; retomada do estado após erro visual. Créditos gerados do registro de assets.

## Testes e aceite V0.2

- Playwright com casos de criar equipe, selecionar arena, jogar contra bot até encerrar, revanche, batalha local, troca forçada, erro inválido, vitória/derrota e retorno ao menu.
- Execução de partidas completas usando conteúdo real e VFX, sem logs de erro bloqueantes. Testar screenshots desktop e telas pequenas.
- Bot não trava e não age fora da vez. Repetir bateria de partidas com seeds e registrar distribuição de ações/duração.
- Em AR simulado, jogar uma partida completa e alternar visualização sem alterar resultado. Não alegar validação física de câmera sem realizá-la.
- UI respeita navegação por teclado, foco, contraste, legibilidade e redução de movimento. Revisar screenshots reais.

Documentar jogabilidade, instruções e limitações. Consolidar V0.2.
