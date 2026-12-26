# Fase 06 — realidade aumentada pela webcam do notebook

Leia BASE-COMUM.md. Esta fase é crítica para a proposta. Faça prova de conceito cedo, antes de construir abstrações extensas.

## Tracking

- Validar biblioteca AR.js com versão Three.js e fluxo de câmera. Avaliar alternativa de marcador fiducial (por exemplo detector OpenCV.js + solvePnP) se a integração não for estável. Provar com vídeo real/fixture. Verificar docs oficiais; não misturar dois render loops conflitantes.
- Implementar interface CameraSource, TrackingProvider, Pose, TrackingStatus e Calibration, isolando adapter. Estados idle, requesting, ready, searching, tracking, temporarilyLost, error e stopped. Detectar marcador conhecido, estimar posição/rotação com dimensão física e parâmetros intrínsecos documentados.
- Compor vídeo com canvas WebGL em mesma proporção, correção de crop/fill, orientação, espelhamento e coordenadas de tela. Tratar aspect ratio diferente, resolução dinâmica e calibração. Espelhamento de selfie não deve inverter orientação física ou comandos.
- Usar transformação rígida no ArenaRoot; suavizar posição/rotação usando filtro parametrizado, rejeitar outliers, evitar salto de escala. Tracking perdido deve indicar estado e ocultar ou congelar apresentação conforme opção clara, sem pausar regras indevidamente. Recuperar com suavização controlada.
- Gerar marcador de referência realmente compatível com o detector, versão imprimível com escala medida e instruções simples. Gerar fixtures de imagens/vídeo com poses e oclusões conhecidas, diferentes ângulos, luz, blur e movimento. Não presumir acesso à impressora; o modo 3D e os testes simulados funcionam sem ela.
- Implementar modos desktop, AR com marcador, composição manual de webcam (sem rastreamento) e replay de câmera para QA. Diferenciar visual e status dos modos. A composição manual permite ajustar posição/escala mesmo sem referência física, mas não afirma ancoragem espacial.

## AR Lab

Seleção de câmera e resolução, preview vídeo, overlay de marcador, alternância de espelhamento, escala e orientação, calibração, métricas de pose/latência/jitter, depuração opcional, captura de diagnóstico local mediante ação expressa, botão parar câmera e retornar. Implementar permissão negada, câmera ocupada, ausência de equipamento, HTTPS/localhost, troca de dispositivo e cleanup de MediaStream/loop.

Desenvolver com webcam frontal integrada em mente; permitir referência em ângulo inclinado ou vertical com ajuste de orientação. Não depender de uma webcam sobre a mesa, sensor de profundidade ou HMD. Sombras virtuais e oclusão virtual devem ter apresentação plausível, com limites de composição por webcam 2D documentados.

## Testes e gate V0.1

- Testar detecção em imagens/frames com poses conhecidas e medir erro de reprojeção, jitter, tempo de recuperação e falhas. Definir limiares realistas após baseline; registre valores.
- Playwright com fake-media e vídeo próprio/sintético verifica fluxo, perda/retorno do marcador, layout e liberação de tracks; não conta como teste físico.
- Capturar imagens de arena posicionada com dois combatentes em múltiplas poses. Inspecionar alinhamento, profundidade relativa, escala, jitter e orientação.
- Quando webcam física acessível mediante permissão, testar com referência física de tamanho conhecido e gravar apenas evidência autorizada. Se não houver referência ou câmera, STATUS NOT_RUN/BLOCKED para esse teste, instruções curtas de verificação e continuação das fases.
- Validar fallback sem câmera e que a cena 3D compartilhada mantém qualidade.

Consolide V0.1 com evidências reais e atualize roadmap.
