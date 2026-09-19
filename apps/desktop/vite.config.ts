import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  clearScreen: false,
  plugins: [react()],
  server: {
    port: 1420,
    strictPort: false,
    // Bind IPv4 explicitly: Node >= 17 resolves "localhost" to ::1 and binds
    // IPv6 only, but WebView2 (Tauri devUrl) resolves localhost to 127.0.0.1
    // first — the mismatch leaves the desktop shell permanently blank in dev.
    host: "127.0.0.1",
  },
  envPrefix: ["VITE_", "TAURI_"],
  build: {
    target: ["es2021", "chrome100", "safari13"],
    minify: !process.env.TAURI_DEBUG ? "esbuild" : false,
    sourcemap: !!process.env.TAURI_DEBUG,
  },
});