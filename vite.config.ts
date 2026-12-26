import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => ({
  root: "apps/web",
  plugins: [react()],
  define: { __ARENA_CLOUD__: JSON.stringify(mode === "cloud") },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api":
        mode === "cloud" ? "http://127.0.0.1:3002" : "http://127.0.0.1:3001",
      "/catalog-assets": "http://127.0.0.1:3002",
      "/socket": { target: "ws://127.0.0.1:3001", ws: true },
    },
  },
  build: {
    outDir: "../../dist/web",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three";
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id))
            return "react";
        },
      },
    },
  },
}));
