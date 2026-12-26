import { createServer } from "node:http";
import { cloudHttp } from "../apps/server/src/cloud-http";
import { createCloudSocket } from "../apps/server/src/cloud-socket";
import { readFileSync, statSync, existsSync } from "node:fs";
import { resolve, extname, sep } from "node:path";

const http = createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  if (
    process.env.CLOUD_SERVE_WEB === "1" &&
    req.method === "GET" &&
    !path.startsWith("/api/")
  ) {
    const root = resolve("dist/web");
    const file = resolve(
      root,
      "." +
        (path === "/" || path.startsWith("/play/")
          ? "/index.html"
          : decodeURIComponent(path)),
    );
    const mime: Record<string, string> = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".json": "application/json",
      ".png": "image/png",
      ".glb": "model/gltf-binary",
      ".svg": "image/svg+xml",
      ".woff2": "font/woff2",
    };
    if (
      file.startsWith(root + sep) &&
      existsSync(file) &&
      statSync(file).isFile()
    ) {
      res.setHeader(
        "Content-Type",
        mime[extname(file)] ?? "application/octet-stream",
      );
      res.end(readFileSync(file));
      return;
    }
  }
  void cloudHttp(req, res);
});
const socket = createCloudSocket();
http.listen(Number(process.env.CLOUD_API_PORT ?? 3002), "127.0.0.1", () =>
  console.log("Cloud API local pronta"),
);
// The smoke harness uses the same socket factory as the Vercel entry point.
http.on("upgrade", (req, connection, head) =>
  socket.emit("upgrade", req, connection, head),
);
