# Reprodukovatelný experiment nad kontrolami BPS

Experiment je dokončený, samostatný a nemění aplikaci ani databázi. Jde o vlastní aplikovanou analýzu skutečné historické evidence. Metodické zdroje podporují pravidla vyhodnocení; cíle, transformace, příznaky, výpočet a interpretace jsou navrženy pro tento soubor.

## Co bylo ověřeno

Období od 14. 7. 2026 obsahuje 106 reportů a 8 030 výsledků. Model se učí pouze na hlavních BPS Rapotín a Vyškov. Následující hlášený stav je odhadován z již zaznamenané historie. Výsledky jsou časově oddělené. Model lépe řadí případy, ale při zmrazeném validačním prahu nalézá méně závad než přenos posledního stavu. Automatické provozní nasazení proto není výsledkem experimentu.

Analýza je v `Analyza_provoznich_dat.md` a v kapitole 7 diplomové práce. Úplné metriky, části dat a verze jsou v `results/results.json`. Omezení staré evidence (zejména možné zpětné úpravy stavů a datum reportu místo dostupnosti výsledku) jsou podstatnou součástí interpretace.

## Opakování bez zdrojové databáze

Testováno v Pythonu 3.12.14. Příkazy spusť v rozbaleném adresáři balíku:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python reproduce_from_csv.py --results results
.venv/bin/python -m unittest -v test_analysis.py
```

Ve Windows použij místo `.venv/bin/python` cestu `.venv\Scripts\python.exe`.

CSV replay načte dodané tréninkové, validační a testové příznaky, znovu odhadne model, vybere prahy pouze z validace a nezávisle přepočítá čtyři metody. Porovnává skóre, prahy, AP, precision, recall, F1 a matice záměn. Tolerance pro čísla s pohyblivou řádovou čárkou je 1e-10. Tento kratší postup neověřuje extrakci z SQLite ani věcnou správnost historických stavů.

## Úplné opakování ze SQLite

Použij původní dodanou kopii, jejíž SHA-256 je:

`fe3d7c8a7846fc4fce9963dac827ef520945a33cf16bdfbf91b0619ae52c9d03`

```bash
.venv/bin/python analyze.py --db '/cesta/db (kopie).sqlite' --out results_new
```

Původní databáze se otevře s SQLite `mode=ro`. Skript kontroluje quick_check a shodu hashe před a po výpočtu. Nevyžaduje Azure SQL, Entra ani změnu aplikace. Samotný soubor SQLite není v balíku; jeho kopii již má autor práce. Pro úplné opakování musí být dostupná právě tato kopie.

Následující kontrola porovná výsledné výstupy:

```bash
.venv/bin/python - <<'PYCODE'
from pathlib import Path
for original in sorted(Path('results').iterdir()):
    if original.is_file():
        other = Path('results_new') / original.name
        assert original.read_bytes() == other.read_bytes(), original.name
print('Všech dvanáct souborů je shodných po bajtech.')
PYCODE
```

Shoda po bajtech byla ověřena dvěma úplnými běhy v uvedeném prostředí. Na jiné verzi Pythonu, numerických knihoven či vykreslovače se může lišit reprezentace čísel nebo PNG; proto jsou uchovány i jednotlivé metriky a kontrola s numerickou tolerancí. SHA256SUMS.json ověřuje neporušenost dodaných souborů, nikoliv automatickou přenositelnost výpočtu mezi verzemi.

## Obsah balíku a vazba na zdroj

- `analyze.py`: extrakce, příprava, modelování, bootstrap, výstupy.
- `reproduce_from_csv.py`: opakování modelového kroku nezávisle na extrakci.
- `test_analysis.py`: osm věcných kontrol transformací a časových pravidel.
- `PROTOKOL_PRED_VYPOCTEM.md`: původní plán a transparentní dodatek po kontrole změny definice.
- `DATA_DICTIONARY.md`: významy polí a rozhodnutí o zacházení s chybějícími údaji.
- `results/selected_results.csv`: všechny vybrané výsledky, bez jmen osob, e-mailů a volných komentářů.
- `results/daily_primary.csv`: analytické denní řádky s původními ID a epochou definice.
- `results/train.csv`, `validation.csv`, `test.csv`: modelové dvojice; skóre a klasifikace jsou připojeny pouze k testu.
- `results/monthly.csv`, `plant_summary.csv`: popisné agregace. Čísla provozů jsou historická Locations.Id, ne podlokality nové aplikace.
- `results/coefficients.csv`: koeficienty standardizovaných příznaků; nejsou příčinnými účinky.
- `results/*.png`: grafy; pro práci byly použity měsíční podíly a křivka precision–recall.
- `checks.log`, `csv-replay.log`, `reproducibility.json`: ověření výpočtu.

Odvozené CSV obsahují skutečné provozní výsledky, a proto představují datovou přílohu pro autora a oprávněné posuzovatele. Oddělení zdrojových skriptů od provozních tabulek umožňuje případné zveřejnění očištěného kódu podle dohody s firmou; tento balík se automaticky nikam nepublikuje.

## Metodické zdroje

- Oracle. Data mining process: https://docs.oracle.com/html/B14339_01/5dmtasks.htm
- Scikit-learn 1.8. Common pitfalls: https://scikit-learn.org/1.8/common_pitfalls.html
- Scikit-learn 1.8. Cross-validation: https://scikit-learn.org/1.8/modules/cross_validation.html
- Scikit-learn 1.8. LogisticRegression: https://scikit-learn.org/1.8/modules/generated/sklearn.linear_model.LogisticRegression.html
- Scikit-learn 1.8. Metrics: https://scikit-learn.org/1.8/modules/model_evaluation.html

Protokol a výsledky neprokazují předpověď fyzických poruch, nové nezávislé závady ani splnění všech naplánovaných kontrol. Účelem je ověřit vymezenou možnost využití centrálních dat podle bodu 6 zadání a určit podmínky dalšího rozvoje.
