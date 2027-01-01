# Dashivo Rețete

Dashboard de rețete în stil Dashivo, în 20 de secțiuni. **Regula: nicio rețetă fără fotografie.** `scripts/parse.py` oprește construirea dacă o rețetă nu are poză, dacă o poză e folosită de două ori sau dacă un titlu se repetă.

## De unde vine fiecare rețetă
- **Cu sursă și poza ei originală** (`data/sourced/`): ingredientele și cantitățile vin din pagina-sursă, pașii sunt rescriși pe scurt, iar poza este cea de pe aceeași pagină. Pagina rețetei arată site-ul, linkul original, autorul și drepturile.
  - [TheMealDB](https://www.themealdb.com): termenii permit copierea și modificarea conținutului API cu link la sursă; pozele se încarcă direct de pe serverul lor și rămân ale autorilor. Nu se apelează API-ul la rulare. Timpul și porțiile sunt estimate, pentru că sursa nu le dă.
  - [Public Domain Recipes](https://publicdomainrecipes.com) (Unlicense, domeniu public): pozele autorilor sunt copiate în `img/`.
  - Rețete NHLBI de pe [MedlinePlus](https://medlineplus.gov/recipes/) (domeniu public): pozele sunt copiate în `img/`.
- **Din Notion** („Retete de mancare”): pozele salvate acolo, preluate de pe alte site-uri; pagina rețetei spune de pe ce site vine poza.
- **Compuse de Claude** după varianta clasică (nu au o pagină-sursă): au o poză reală a preparatului de pe Wikimedia Commons, cu autor și licență. Nu sunt poze ale rețetei scrise aici.

Numărul la zi pe fiecare origine apare în site, la Setări → Sursa datelor. La 01.01.2027: 273 cu sursă, 47 din Notion, 212 compuse de Claude.

## Politica de fotografii
- Nu se generează și nu se desenează imagini.
- Dacă o poză externă nu se mai încarcă, rețeta iese din liste pe acel dispozitiv până la următoarea deschidere.
- Dacă o poză nu se potrivește, butonul „Ascunde rețeta” o scoate din listă; o poți readuce din Setări.
- `python3 scripts/check_images.py` verifică toate pozele (cu `--all` și pe cele de pe Wikimedia, care limitează cererile).
- `python3 scripts/prune.py --nophoto <numere>` șterge definitiv rețete din datele-sursă.

Site static, fără backend: `index.html` conține totul.

## Secțiuni
Mic dejun · Supe & ciorbe · Mâncare gătită · Carne & pește · Paste, risotto & pizza · Cereale & vegetal · Salate & bowl-uri · Sandvișuri & wrap-uri · Gustări & aperitive · Asia · India · Mediterana & Orient · Mexic & America Latină · Clasice americane & britanice · România & Europa de Est · Europa de Vest & Nord · Pâine & patiserie · Conserve, dulcețuri & murături · Băuturi & smoothie · Deserturi

## Filtre avansate
- Multi-selecție (sau între opțiuni, și între grupuri): dietă, proteine, masă, nivel, metodă de gătit, bucătării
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
- Româna e limba-sursă. Textele din interfață, titlurile, ingredientele (cantități, unități, nume) și pașii de preparare au traduceri în celelalte 5 limbi. Traducerile sunt aplicate la rulare (`src/js/01-i18n.js`), cheia fiind textul românesc.
- Căutarea și filtrele „Conține / Fără" înțeleg și numele traduse (ex. „chicken").
- Rămân neschimbate: textele scrise de tine (notițe, liste proprii), numele autorilor și licențele fotografiilor, numele de fișiere de pe Wikimedia.
- Fișiere: `data/i18n/tr/*.txt` (traduceri, câmpuri separate prin `|`, ordine en|de|fr|es|it), `scripts/i18n_build.py` (le îmbină în `data/i18n/*.json`), `scripts/build.py` (le inserează în `index.html`), `scripts/i18n_crawl.py <limbă> <iesire.json>` (parcurge site-ul cu Playwright și listează textele rămase netraduse).
- Calitate: traducere automată; pentru un text greșit, corectează linia din `data/i18n/tr/` și reconstruiește.

## Construire
- Reconstruire: `python3 scripts/build.py` (citește `data/recipes.json` + `src/`)
- Rețete din Notion: se exportă în `data/raw_*.json`
- Rețete cu sursă: `data/sourced/*.txt` (rețetă + traduceri) și `index.json` (legături, autor, poză) → `python3 scripts/sourced.py` → `data/extra_sourced.json`
- Rețete compuse de Claude: `data/extra.json`, `data/extra_world*.json` (orice `data/extra*.json` se îmbină automat)
- Apoi `python3 scripts/parse.py` (ingrediente, dietă, proteine, nivel) și `python3 scripts/build.py`
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push

## v1.1 (2026-12-17)

Standard vizual Dashivo: logo fin în meniu, meniu îngust, iconițe mici, fără texte tăiate, favicon propriu și doar numele aplicației în tab (`standard.css`).
