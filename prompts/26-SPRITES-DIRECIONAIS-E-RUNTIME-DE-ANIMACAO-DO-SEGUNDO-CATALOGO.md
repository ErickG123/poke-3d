# Fase 26 — sprites direcionais e runtime de animação do segundo catálogo
Leia BASE-COMUM.md. Integre os recursos importados ao Sprite Runtime existente com a estética 2.5D do projeto, de forma eficiente e reproduzível.
Normalização
- Ler metadados reais de spritesheets. Construir atlas/manifest com frame rect, pivô, origem, offset, direção, duração, sequência, loop e eventos de animação. Suportar PNG alpha, margens, padding, UV e filtro nearest. Validar dados e não recortar personagens por estimativa sem verificação.
- Mapear direções do pacote ao sistema canônico documented do projeto (alvo de oito direções quando fornecidas). Tratar ordem, espelhamento apenas quando permitido/visualmente adequado, histerese e orientação relativa à câmera.
- Mapeie ações disponíveis aos clips do runtime (idle, locomoção, ataque físico, conjuração, hit, derrota, vitória). Defina fallback seguro por ação e anatomia quando permitido. Não gerar sprites de personagens protegidos para preencher lacunas. Conteúdo crítico ausente fica incompleto/restrito; não alegue animação integral.
- Preserve proporções e arte fornecida, use escalas relativas, pivôs de contato, altura e sombra, anchors de VFX, sprite billboard controlado e transparência. Diferencie bípedes, quadrúpedes, voadores e corpos grandes/pequenos. Calcular sugestões de bounds/sockets a partir de geometria ou metadata quando possível, permitir configuração automatizada validada.
- Integrar portrait/ícones autorizados quando presentes, placeholders de interface neutros identificados apenas em staging e diagnóstico. Não substituir personagens por similares inventados em modo anunciado como pacote real.
- Gerar previews, contact sheets por espécie/forma/ação/direção e clipes curtos de movimento. Otimizar atlas, carregamento preguiçoso e disposal. Reusar renderer e Sprite Lab.
Validação
- Testes de frame/duração, direção de fronteira, clip ausente, transição, pause/skip, mudança de visualização, escala, pivô e reset.
- Matriz real de cobertura por criatura. Capturar todas as direções/actions disponíveis e revisar visualmente amostras por anatomia, registrando problemas e correções.
- Demonstrar dois combatentes do pacote de teste autorizado em arena 3D e AR por fixture, em diferentes ângulos, com sombra e escala corretas.
- Rodar regressão dos atlas e criaturas originais. Não regenerar arte fonte sem necessidade. Reportar diferença entre "importado", "validado" e "jogável".
