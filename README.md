# Dashivo Rețete

Dashboard de rețete în stil Dashivo, cu datele din Notion („Retete de mancare”, 51 rețete).
Site static, fără backend: `index.html` conține totul.

- Reconstruire: `python3 scripts/build.py` (citește `data/recipes.json` + `src/`)
- Reîmprospătare din Notion: se exportă rețetele în `data/raw_*.json`, apoi `python3 scripts/parse.py` și `build.py`
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push
