# Dashivo Rețete

Dashboard de rețete în stil Dashivo: **292 de rețete** în 15 secțiuni.

- 51 rețete vin din Notion („Retete de mancare”)
- 73 sugestii sănătoase (porții de 1 persoană, pachet pentru lucru)
- 168 rețete clasice internaționale, mai avansate (bucătărie și nivel de dificultate: Ușor / Mediu / Avansat)

Site static, fără backend: `index.html` conține totul.

## Secțiuni
Mic dejun · Supe & ciorbe · Mâncare gătită · Carne & pește · Paste, risotto & pizza · Cereale & vegetal · Salate & bowl-uri · Sandvișuri & wrap-uri · Gustări & aperitive · Asia · India · Mediterana & Orient · Mexic & America Latină · Clasice americane & britanice · Deserturi

## Construire
- Reconstruire: `python3 scripts/build.py` (citește `data/recipes.json` + `src/`)
- Rețete din Notion: se exportă în `data/raw_*.json`
- Sugestii sănătoase: `python3 scripts/extra_recipes.py` → `data/extra.json`
- Rețete internaționale: `python3 scripts/extra_world.py` → `data/extra_world.json` (orice `data/extra_*.json` se îmbină automat)
- Apoi `python3 scripts/parse.py` (ingrediente, dietă, proteine, nivel) și `python3 scripts/build.py`
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push
