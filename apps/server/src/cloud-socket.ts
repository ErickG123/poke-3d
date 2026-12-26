import { createServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { z } from "zod";
import { validOrigin } from "./cloud-http";
import { authenticate, readRoom, roomChanged } from "./cloud-rooms";
import { rateLimit } from "./cloud-db";

export function createCloudSocket() {
  const server = createServer((_req, res) => {
    res.writeHead(426, { "Content-Type": "application/json" });
    res.end('{"error":"WebSocket required"}');
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 2048 });
  server.on("upgrade", (req, socket, head) => {
    if (!validOrigin(req)) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, (ws) =>
      sockets.emit("connection", ws),
    );
  });
  sockets.on("connection", (ws) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let started = false;
    const handshake = setTimeout(
      () => ws.close(1008, "Handshake required"),
      5000,
    );
    const lifetime = setTimeout(() => ws.close(1000, "Reconnect"), 45000);
    const send = (value: unknown) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(value));
    };
    ws.on("message", async (raw) => {
      if (started) {
        ws.close(1008, "One subscription per connection");
        return;
      }
      started = true;
      clearTimeout(handshake);
      try {
        const msg = z
          .object({
            code: z.string().regex(/^\d{6}$/),
            token: z.string().regex(/^[a-f0-9]{64}$/),
            after: z.number().int().min(0).optional(),
          })
          .parse(JSON.parse(raw.toString()));
        const profile = await authenticate(msg.token);
        if (!(await rateLimit("socket:" + profile, 60))) {
          ws.close(1008, "Rate limit");
          return;
        }
        let revision = msg.after;
        const tick = async () => {
          if (ws.readyState !== WebSocket.OPEN) return;
          try {
            if (
              revision === undefined ||
              (await roomChanged(msg.code, revision))
            ) {
              const data = await readRoom(msg.code, profile, revision);
              revision = data.snapshot.revision;
              send({
                type: "update",
                snapshot: data.snapshot,
                events: data.events,
              });
            }
            timer = setTimeout(() => void tick(), 4000);
          } catch {
            ws.close(1011, "Resynchronize");
          }
        };
        await tick();
      } catch {
        ws.close(1008, "Invalid subscription");
      }
    });
    ws.on("close", () => {
      clearTimeout(handshake);
      clearTimeout(lifetime);
      if (timer) clearTimeout(timer);
    });
    ws.on("error", () => ws.close());
  });
  return server;
}
