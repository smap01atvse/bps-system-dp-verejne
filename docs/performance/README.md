# Výkonnostní testování finální I4

Hlavní výstup je `BPS_vykonnostni_protokol.md`. Tabulky jsou také v CSV a graf v PNG. Podrobné naměřené hodnoty a prostředí obsahuje `results/`.

## Zopakování zde provedených laboratorních měření

Potřebujete Node 24, Python 3, závislosti projektu podle souboru `package-lock.json` a Chromium pro Playwright. Skripty pracují s přiloženým zdrojovým kódem finální I4; nestahují jinou implementaci aplikace.

V projektu nejprve spusťte:

```bash
npm ci
npm run db:generate
npx playwright install chromium
```

Na Linuxu/Windowsu případně doinstalujte potřebné knihovny Playwrightu v tomtéž prostředí, ve kterém poběží prohlížeč. Následně z kořene projektu `bps-system`:

```bash
python3 docs/performance/performance-tests/run-local.py \
  --project . \
  --output ../bps-performance-local
```

Pokud používáte vlastní kompatibilní Chromium, přidejte `--chromium /absolutni/cesta/k/chromium`. Bez tohoto parametru se použije prohlížeč instalovaný nástrojem Playwright. V tomto měření bylo použito headless Chromium 158.0.8127.0.

Skript sestaví aplikaci a samostatné testovací prostředí pro prohlížeč (fixture), změří 5 profilů po 20 bězích, 9 exportních variant po 20 bězích a 4 varianty agregace po 10 bězích. Zátěžové běhy provádí postupně. Dva zahřívací běhy každé varianty nezapočítává. Při větších exportech je nutná dostatečná kapacita operační paměti. Při tomto měření dosáhla maximální rezidentní paměť procesu (RSS) přibližně 705 MiB.

API pro měření v prohlížeči je syntetické. Agregační a exportní měření obsahují skutečný výpočetní kód backendu a syntetická data. `vite.config.mjs` mění pouze testovací sestavení a rozšiřuje syntetickou galerii na 200/1 000 kontrol, neupravuje produkční zdroj.

Výsledky jsou závislé na hardwaru, verzi prohlížeče a zatížení počítače. Pro srovnání verzí použijte stejnou sadu, stejné prostředí a objem dat, se souběžnými úlohami omezenými na minimum. Dodané CSV zachycuje tento konkrétní běh, po opakování je nenahrazujte bez aktualizace protokolu.

## Soubory a integrita

- `results/ui/`: 100 měřených UI průchodů, p50/p95/max, pomocné laboratorní LCP/CLS a dlouhé úlohy.
- `results/exports/`: CPU časy, maximum paměti procesů a syntetické vzorové XLSX.
- `results/aggregation/`: doby výpočetní fáze již načtených dat.
- `results/xlsx-validation.json`: kontrola ZIP, XML a počtu detailních řádků všech devíti souborů; nejde o ruční otevření v Excelu.
- `results/production-assets.json`: velikost skutečných JS/CSS souborů produkčního webu, včetně velikosti gzip; produkční vstup je od testovací fixture odlišný.
- `results/source-integrity.json`: původní zdroj a projektové docs zůstaly beze změny.
- `results/environment.json`: prostředí a SHA-256 vstupního archivu a lockfilu.

## Zátěž API nad SQL Serverem

Postup pro oba profily je v [návodu SQL zátěže](performance-tests/README.md). Dodané výsledky jsou v `results/sql/` (intenzivní profil) a `results/sql-realistic/` (profil běžného provozu). Tabulky `sql-zatez.csv` a `sql-realny-provoz.csv` slouží k porovnání s kapitolou 6.5. Soubor `results/source-integrity.json` popisuje stav při původním měření, nikoli pozdější jazykové úpravy dokumentace.
