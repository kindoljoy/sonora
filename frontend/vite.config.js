import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dev: /api and /sanctum are proxied to Laravel so the SPA and API share an
// origin (Sanctum cookie auth, no CORS).
// Build: output goes into Laravel's public/app, and Laravel serves the SPA
// itself (routes/web.php), so production is also a single origin.
const backend = process.env.VITE_BACKEND_URL ?? "http://127.0.0.1:8000";

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  base: command === "build" ? "/app/" : "/",
  build: {
    outDir: "../backend/public/app",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": { target: backend, changeOrigin: false },
      "/sanctum": { target: backend, changeOrigin: false },
    },
  },
}));
