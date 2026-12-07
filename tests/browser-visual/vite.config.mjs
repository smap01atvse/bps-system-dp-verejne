import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  root,
  publicDir: fileURLToPath(new URL("../../apps/web/public", import.meta.url)),
  envDir: root,
  plugins: [
    {
      name: "explicit-visual-fixture-only",
      enforce: "pre",
      resolveId(id) {
        if (id.endsWith("/api/auth") || id === "./auth")
          return root + "auth.ts";
      },
    },
  ],
  esbuild: { jsx: "automatic" },
  server: {
    host: "127.0.0.1",
    port: 5190,
    strictPort: true,
    fs: { allow: [fileURLToPath(new URL("../..", import.meta.url))] },
  },
});
