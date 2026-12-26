# Fluxos

```text
UI -> Choice -> engine pura -> Battle/Eventos -> renderer
                     ^
                     |
WebSocket -> validação e sessão -> servidor autoritativo -> SQLite

Webcam -> detector local -> pose -> raiz da cena
Blender/Python -> GLB + preview -> manifesto -> renderer
Modelos procedurais -> atlas PNG + metadados -> sprites
```

O renderer nunca altera HP. A perda de pose oculta a cena sem interromper as regras. O vídeo não passa pelo WebSocket.
