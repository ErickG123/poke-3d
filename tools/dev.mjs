import { spawn } from "node:child_process";
const children = ["server", "dev"].map((script) =>
  spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", script], {
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
);
let closing = false;
function stop(code = 0) {
  if (closing) return;
  closing = true;
  children.forEach((c) => c.kill());
  process.exitCode = code;
}
children.forEach((c) => c.on("exit", (code) => stop(code ?? 1)));
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
