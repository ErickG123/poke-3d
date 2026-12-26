# Fase 16 — expansão mobile AR e alinhamento compartilhado

Leia BASE-COMUM.md. Preserve webcam desktop como experiência principal. Acrescente suporte opcional para celulares sem exigir aquisição de hardware.

## Implementação

- Adaptar UI touch, orientação, safe areas, DPR e qualidade gráfica; seleção de câmera traseira quando disponível. Tratar permissão, pausa de app, troca de câmera, tela bloqueada e consumo de bateria.
- Testar câmera e AR com marcador no navegador móvel, usando mesmo TrackingProvider. Manter fallback de arena 3D e composição manual.
- Detectar capacidade WebXR em runtime, secure context, suporte a immersive-ar e hit-test, features adicionais opcionais. Verificar documentação oficial de WebXR e Android/ARCore (e possibilidades iOS no momento de implementação). Implementar XRProvider isolado, sem depender de API inexistente.
- Em dispositivos compatíveis, solicitar sessão somente por ação do usuário, mostrar retículo de hit-test, permitir colocar arena, reposicionar, ajustar escala, redefinir/resetar, encerrar e recuperar. Não enviar frames de câmera ao servidor. Usar recursos WebXR conforme suporte, sem prometer oclusão/anchors persistentes quando indisponíveis.
- Suportar modo de duas pessoas em um mesmo espaço pelo marcador físico conhecido, calibrando lado, orientação, escala e origem num sistema canônico. Servidor sincroniza a partida e configuração do campo, não os pixels. Cada dispositivo calcula sua própria pose do marcador. Definir calibração, status e inconsistência. Não afirmar alinhamento universal sem referências comuns.
- Em partidas remotas, cada jogador posiciona sua arena local independentemente. Experiência multiplayer preservada ao trocar 3D/marker/WebXR.
- Preparar HTTPS local/documentação de teste via rede local, sem publicar nem abrir portas públicas automaticamente.

## Testes e aceite

- Testes automatizados de capability detection, orientação, sessão negada, hit-test simulado, mudança de modo, cleanup e resposta touch.
- Playwright viewports mobile e fixture de câmera; emulador/test adapter quando disponível. Não contar como teste real ARCore/iOS.
- Quando Android compatível estiver disponível, executar testes físicos de posicionamento e duas câmeras se possível, verificando tracking drift, escala e origem. Sem hardware registre NOT_RUN com instrução precisa e mantenha desktop funcional.
- Medir performance móvel real quando possível; documentar matriz navegador/dispositivo/capacidade com apenas resultados observados.
