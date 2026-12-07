import { build } from "vite";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
const target = resolve(process.argv[2] ?? "test-results/preview");
await build({ configFile: "tests/browser-visual/vite.config.mjs", base: "./", build: { outDir: target, emptyOutDir: true } });
// The frame changes its actual viewport; the app uses its production CSS and React components.
await writeFile(resolve(target,"review.html"), `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BPS — kontrola obrazovek I1</title>
<style>body{margin:0;background:#dce1e7;font:14px Arial,sans-serif;color:#21344c}header{padding:12px 20px;background:white;display:flex;gap:20px;align-items:center;flex-wrap:wrap}select{padding:8px;min-height:44px}main{padding:16px;overflow:auto}iframe{display:block;border:1px solid #9ca7b5;margin:auto;background:white}p{margin:0}a{color:#004283}</style>
<header><strong>BPS · kontrola skutečných komponent</strong><label>Rozlišení <select id="size"><option value="1280,900">Desktop 1280 × 900</option><option value="1600,1200">Desktop 1600 × 1200</option><option value="1024,768">Tablet 1024 × 768</option><option value="768,1024">Tablet 768 × 1024</option><option value="390,844">Mobil 390 × 844</option></select></label><label>Role <select id="role"><option value="ADMIN">Administrátor</option><option value="OPERATOR">Operátor</option></select></label><label>Data <select id="dataset"><option value="1">Katalog pro náhledy</option><option value="0">Interakční scénář</option></select></label><p>Syntetická data · bez přihlášení a SQL · správní změny se neukládají</p></header>
<main><iframe title="Náhled BPS" id="app" width="1280" height="900" src="./index.html?role=ADMIN&gallery=1"></iframe></main>
<script>const frame=document.getElementById('app');document.getElementById('size').addEventListener('change',event=>{const [w,h]=event.target.value.split(',');frame.width=w;frame.height=h;});function refreshFrame(){frame.src='./index.html?role='+document.getElementById('role').value+'&gallery='+document.getElementById('dataset').value;}document.getElementById('role').addEventListener('change',refreshFrame);document.getElementById('dataset').addEventListener('change',refreshFrame);</script></html>`);
console.log(`Visual preview built: ${target}/review.html`);
