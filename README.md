# Dashivo Rețete

Carte de bucate digitală în stil Dashivo: 488 de preparate celebre din 53 de bucătării ale lumii, în 20 de secțiuni, cu meal planner și listă de cumpărături.

**Regula: doar preparate celebre, doar cu fotografie profesională.** `scripts/parse.py` oprește construirea dacă o rețetă nu are poză, dacă o poză e folosită de două ori sau dacă un titlu se repetă.

## Fotografii și selecție (v3.0)
- `data/pro.json` (număr rețetă → id Pexels) și `img/pro/` (1000×750, plus `s/` 480×360 pentru liste) au prioritate peste orice altă poză. Fotografiile arată același preparat, nu sunt făcute după rețeta scrisă aici.
- Nu se generează și nu se desenează imagini. Credite: Pexels, TheMealDB.
- `data/exclude.json`: numerele scoase de pe site (preparate puțin cunoscute sau fără fotografie bună). Șterge un număr de aici ca să readuci rețeta.
- `data/fame.json`: ordinea „Recomandate”, de la cele mai celebre în jos.
- `data/new_classics.txt` → `python3 scripts/classics.py`: clasice adăugate cu traduceri cu tot.
- Pașii se afișează câte o propoziție (`scripts/steps.py`).
- Dacă o poză externă nu se mai încarcă, rețeta iese din liste pe acel dispozitiv până la următoarea deschidere. `python3 scripts/check_images.py --all` le verifică pe toate.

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
- Rămân neschimbate: textele scrise de tine (notițe, liste proprii).
- Fișiere: `data/i18n/tr/*.txt` (traduceri, câmpuri separate prin `|`, ordine en|de|fr|es|it), `scripts/i18n_build.py` (le îmbină în `data/i18n/*.json`), `scripts/build.py` (le inserează în `index.html`), `scripts/i18n_crawl.py <limbă> <iesire.json>` (parcurge site-ul cu Playwright și listează textele rămase netraduse).
- Calitate: traducere automată; pentru un text greșit, corectează linia din `data/i18n/tr/` și reconstruiește.

## Construire
- Reconstruire completă: `sourced.py` → `classics.py` → `parse.py` → `i18n_extract.py --data` → `i18n_build.py` → `build.py` (toate în `scripts/`)
- Datele: `data/raw_*.json`, `data/extra*.json`, `data/sourced/*.txt`; orice `data/extra_*.json` se îmbină automat
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push

## v1.1 (2026-12-17)

Standard vizual Dashivo: logo fin în meniu, meniu îngust, iconițe mici, fără texte tăiate, favicon propriu și doar numele aplicației în tab (`standard.css`).
