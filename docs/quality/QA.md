# Verificação de qualidade

Comandos reproduzíveis

```powershell
npm run qa:all
npm run test:e2e
npm run asset:validate
npm run sprites:validate
npm run ar:fixture
```

Evidências locais em artifacts/qa e artifacts/assets. Os testes de regras incluem mil partidas seeded. Testes de duplas e competição verificam invariantes e avanço. O navegador sintético usa Chromium com fake-media e o arquivo marker.y4m.

## Webcam física — NOT_RUN

Em localhost, abra Laboratório AR, permita a câmera e apresente o marcador com quadrado preto de 100 mm. Mova e incline a referência, oculte por um segundo e reapresente. Verifique alinhamento, estabilidade, recuperação e encerramento da câmera ao sair. Registre navegador, resolução e resultado com consentimento. Não grave vídeo sem autorização.

## Mobile WebXR — NOT_RUN

Em navegador e dispositivo com immersive-ar e hit-test, abra a arena em HTTPS, solicite AR móvel, selecione um plano e reposicione. Teste encerramento e retorno ao 3D. Para alinhamento compartilhado, a implementação ainda requer trabalho adicional.

## Limites

Simulação de câmera e testes headless não comprovam desempenho ou rastreamento físico. A meta de 30 FPS sustentados em notebook suportado requer medição física. A revisão visual integral e o gate final ainda estão pendentes.
