import { readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig } from "vitest/config";
export default defineConfig({
  plugins: [
    {
      name: "bps-offline-shell",
      generateBundle(_options, bundle) {
        const assets = Object.keys(bundle).filter(
          (p) => !p.includes("redirect") && !p.endsWith(".map"),
        );
        const revision = createHash("sha256")
          .update(
            JSON.stringify(
              Object.entries(bundle).map(([k, v]) => [
                k,
                v.type === "chunk" ? v.code : String(v.source),
              ]),
            ),
          )
          .digest("hex")
          .slice(0, 16);
        const files = [
          "/",
          ...assets.map((p) => "/" + p),
          "/engineering.svg",
          ...readdirSync(new URL("./public/icons", import.meta.url)).map(
            (p) => "/icons/" + p,
          ),
        ];
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `const CACHE='bps-shell-${revision}';const FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bps-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname==='/redirect.html')return;if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/')));else if(FILES.includes(u.pathname))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});`,
        });
      },
    },
  ],
  envDir: "../..",
  build: {
    rollupOptions: {
      input: { main: "index.html", redirect: "redirect.html" },
      output: {
        manualChunks: { msal: ["@azure/msal-browser"], qr: ["@zxing/browser"] },
      },
    },
  },
  esbuild: { jsx: "automatic" },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": process.env.BPS_API_PROXY_TARGET ?? "http://127.0.0.1:3000",
    },
  },
  test: { environment: "jsdom" },
});
