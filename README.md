# Dashivo Rețete

Dashboard de rețete în stil Dashivo: **361 de rețete cu fotografie**, în 20 de secțiuni. Se afișează doar rețetele care au o fotografie reală; celelalte 212 sunt păstrate în `data/recipes_all.json`, dar ascunse în site.

## De unde vine fiecare rețetă
- **50 din Notion** („Retete de mancare”). Au fotografiile salvate acolo, preluate de pe alte site-uri (Rawpixel, WeightWatchers, Instacart etc.). Nu avem licența lor și nu putem verifica dacă poza arată exact preparatul, de aceea pagina rețetei spune de pe ce site vine poza.
- **311 compuse de Claude** după varianta clasică a preparatului (nu sunt copiate de pe o pagină anume). Fiecare are o fotografie reală de pe Wikimedia Commons, cu autor, licență (CC BY, CC BY-SA, CC0 sau domeniu public) și link către pagina fișierului, afișate sub poză.
- Rețeta 51 din Notion („Tocană de cartofi cu afumătură”) nu are poză, deci e ascunsă.

## Politica de fotografii
- Nu se generează și nu se desenează imagini. Fiecare poză e un fișier existent, legat de un element Wikidata al preparatului.
- Poza apare în capul paginii rețetei și într-un card „Așa arată preparatul”, imediat după ingrediente și pași.
- Fotografia arată varianta clasică a preparatului, nu neapărat exact varianta din rețetă (garnitura sau porționarea pot diferi).
- Dacă o poză nu se potrivește, butonul „Ascunde rețeta” o scoate din listă; o poți readuce din Setări.
- `data/photos.json` leagă numărul rețetei de fotografie (fișier, pagină, autor, licență, element Wikidata). `scripts/parse.py` îl aplică și scrie `data/recipes.json` (doar rețetele cu poză) și `data/recipes_all.json` (toate).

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

## Meal planner (pagina principală, v2.0)
- `src/js/15-planner.js`. Generează meniul după persoane, mese, zile, dietă, filtre „Fără”, timp maxim (luni–vineri / weekend), favorite și frigider; evită repetările și ce ai gătit în ultimele 14 zile.
- Vizualizare pe zi, săptămână și lună; mutare prin tragere (desktop) sau din Opțiuni (telefon); porții pe masă, resturi pentru a doua zi, mese blocate, șabloane, export `.ics`, trimitere și tipărire.
- „Fă lista de cumpărături” înlocuiește contribuția anterioară a planului, deci nu dublează cantitățile. Resturile, mesele gătite și zilele trecute nu se cumpără.
- Date: `S.plan[luni][zi][masă] = [{u, id, sv, done, lock, left, src}]`; planurile vechi (un id pe masă) se migrează singure. Fosta pagină „Acasă” este acum `#/descopera`.

## Limbi (EN · DE · FR · ES · IT · RO)
- Butonul cu steag din bara de sus schimbă limba; alegerea se salvează în `localStorage` sub cheia `dashivo-lang`, aceeași cheie ca la celelalte site-uri Dashivo de pe `afilipv08.github.io` (engleza e prima, ca standard Dashivo). Fără alegere salvată se folosește limba browserului, altfel engleza.
- Româna e limba-sursă. Textele din interfață, titlurile, ingredientele (cantități, unități, nume) și cei 959 de pași de preparare au traduceri în celelalte 5 limbi. Traducerile sunt aplicate la rulare (`src/js/01-i18n.js`), cheia fiind textul românesc.
- Căutarea și filtrele „Conține / Fără" înțeleg și numele traduse (ex. „chicken").
- Rămân neschimbate: textele scrise de tine (notițe, liste proprii), numele autorilor și licențele fotografiilor, numele de fișiere de pe Wikimedia.
- Fișiere: `data/i18n/tr/*.txt` (traduceri, câmpuri separate prin `|`, ordine en|de|fr|es|it), `scripts/i18n_build.py` (le îmbină în `data/i18n/*.json`), `scripts/build.py` (le inserează în `index.html`), `scripts/i18n_crawl.py <limbă> <iesire.json>` (parcurge site-ul cu Playwright și listează textele rămase netraduse).
- Calitate: traducere automată; pentru un text greșit, corectează linia din `data/i18n/tr/` și reconstruiește.

## Construire
- Reconstruire: `python3 scripts/build.py` (citește `data/recipes.json` + `src/`)
- Rețete din Notion: se exportă în `data/raw_*.json`
- Sugestii sănătoase: `python3 scripts/extra_recipes.py` → `data/extra.json`
- Rețete internaționale: `python3 scripts/extra_world.py` → `data/extra_world.json` și `python3 scripts/extra_world2.py` → `data/extra_world2.json` (orice `data/extra_*.json` se îmbină automat)
- Apoi `python3 scripts/parse.py` (ingrediente, dietă, proteine, nivel) și `python3 scripts/build.py`
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push

## v1.1 (2026-12-17)

Standard vizual Dashivo: logo fin în meniu, meniu îngust, iconițe mici, fără texte tăiate, favicon propriu și doar numele aplicației în tab (`standard.css`).
