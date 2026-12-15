# Dashivo Rețete

Dashboard de rețete în stil Dashivo: **573 de rețete** în 20 de secțiuni.

- 51 rețete vin din Notion („Retete de mancare”)
- 73 sugestii sănătoase (porții de 1 persoană, pachet pentru lucru)
- 168 rețete clasice internaționale, mai avansate (bucătărie și nivel de dificultate: Ușor / Mediu / Avansat)
- 281 rețete foarte căutate, alese după tendințele Google, topul Semrush și căutările din România (zacuscă, cozonac, papanași, gumbo, birria, banana bread, Dubai chocolate, cocktailuri clasice etc.)

Site static, fără backend: `index.html` conține totul.

## Secțiuni
Mic dejun · Supe & ciorbe · Mâncare gătită · Carne & pește · Paste, risotto & pizza · Cereale & vegetal · Salate & bowl-uri · Sandvișuri & wrap-uri · Gustări & aperitive · Asia · India · Mediterana & Orient · Mexic & America Latină · Clasice americane & britanice · România & Europa de Est · Europa de Vest & Nord · Pâine & patiserie · Conserve, dulcețuri & murături · Băuturi & smoothie · Deserturi

## Filtre avansate
- Multi-selecție (sau între opțiuni, și între grupuri): dietă, proteine, masă, nivel, metodă de gătit, bucătării (44)
- Restricții și gust, calculate orientativ din ingrediente: fără gluten, fără lactoză, fără ouă, fără nuci, fără zahăr adăugat, picant
- Ingrediente: „conține” (toate sau oricare) și „fără”, cu sugestii
- Glisoare: timp maxim, număr de ingrediente, porții minime, nota ta minimă
- „Ce am în frigider”: rețete pentru care ai tot sau îți lipsesc cel mult 2 ingrediente
- Filtre rapide integrate și filtre salvate de tine (rămân în browser)
- Pastile cu filtrele active, ștergere cu un clic, contoare pe secțiuni și o linie de impact: câte rețete rămân și care filtru taie cel mai mult

## Construire
- Reconstruire: `python3 scripts/build.py` (citește `data/recipes.json` + `src/`)
- Rețete din Notion: se exportă în `data/raw_*.json`
- Sugestii sănătoase: `python3 scripts/extra_recipes.py` → `data/extra.json`
- Rețete internaționale: `python3 scripts/extra_world.py` → `data/extra_world.json` și `python3 scripts/extra_world2.py` → `data/extra_world2.json` (orice `data/extra_*.json` se îmbină automat)
- Apoi `python3 scripts/parse.py` (ingrediente, dietă, proteine, nivel) și `python3 scripts/build.py`
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push
