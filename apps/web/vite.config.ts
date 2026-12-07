import { defineConfig } from "vitest/config";
export default defineConfig({
  envDir: "../..",
  build: {
    rollupOptions: {
      input: { main: "index.html", redirect: "redirect.html" },
      output: { manualChunks: { msal: ["@azure/msal-browser"] } },
    },
  },
  esbuild: { jsx: "automatic" },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": process.env.BPS_API_PROXY_TARGET ?? "http://127.0.0.1:3000" },
  },
  test: { environment: "jsdom" },
});
