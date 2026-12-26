# Validação AR física

Estado NOT_RUN. Nenhuma webcam física ou referência impressa foi usada nesta sessão.

## Evidência sintética

npm run test:ar verifica detecção, perda, recuperação, parada, exportação sem IDs de dispositivo e alternância para 3D após um turno. npm run test:ar:poses executa poses em canvas e registra artifacts/qa/ar/pose-metrics.json. A pose inclinada perdeu rastreamento nesta fixture. O erro POSIT observado em quadros detectados foi zero e não equivale a erro físico de reprojeção calibrado.

## Checklist físico

1. Execute npm run dev:full e abra http://127.0.0.1:5173.
2. Entre em Laboratório AR, ative a câmera e selecione a webcam após a primeira permissão.
3. Abra o marcador para impressão. Imprima em A4 a 100% e confira o quadrado preto de 100 mm. Apoie horizontalmente ou fixe verticalmente e escolha o suporte.
4. Confira enquadramento, espelhamento e resolução. Teste referência parada, inclinada, parcial e fora do quadro. Observe perdas e recuperação.
5. Em Arena de batalha, selecione AR marcador, ative a câmera e jogue até o fim. Alterne para Arena 3D e retorne à AR.
6. Pare a câmera e saia da tela. Confira o indicador físico do sistema. Marque os itens efetivamente verificados e exporte o diagnóstico JSON no laboratório.

Registre navegador, notebook e condições com consentimento. O JSON contém agregados e marcações do operador. Não inclui frames, device IDs ou poses individuais. A projeção usa distância focal aproximada. A composição manual não rastreia superfície.

WebXR físico e alinhamento entre dois dispositivos permanecem NOT_RUN. Requerem dispositivos compatíveis e contexto seguro.
