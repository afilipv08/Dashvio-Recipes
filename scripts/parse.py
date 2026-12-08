#!/usr/bin/env python3
"""Merge data/raw_*.json (exported from Notion) into data/recipes.json:
parse ingredient quantities, derive tags (protein, diet, speed, meal) and shopping aisles.
Everything derived is computed from the recipe text; nothing is invented."""
import re
import json, glob, re, unicodedata, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

FR = {'½': .5, '¼': .25, '¾': .75}
UNITS = {'g': 'g', 'kg': 'kg', 'ml': 'ml', 'l': 'l', 'linguriță': 'linguriță', 'lingurițe': 'linguriță', 'lingură': 'lingură', 'linguri': 'lingură',
         'felii': 'felie', 'felie': 'felie', 'cățel': 'cățel', 'căței': 'cățel', 'mână': 'mână'}

# canonical shopping names: (regex on folded text) -> (canonical name, aisle)
CANON = [
 (r'ton in apa', 'ton în apă', 'conserve'), (r'^ton', 'ton în apă', 'conserve'), (r'sardine', 'sardine conservate', 'conserve'),
 (r'fasole alba', 'fasole albă', 'leguminoase'), (r'fasole neagra', 'fasole neagră', 'leguminoase'), (r'fasole rosie', 'fasole roșie', 'leguminoase'),
 (r'fasole verde', 'fasole verde', 'legume'), (r'naut', 'năut', 'leguminoase'), (r'linte rosie', 'linte roșie', 'leguminoase'), (r'linte', 'linte', 'leguminoase'),
 (r'edamame', 'edamame', 'congelate'), (r'mazare', 'mazăre congelată', 'congelate'), (r'legume congelate', 'legume congelate pentru wok', 'congelate'),
 (r'piept de pui|^pui|carne tocata de pui|carne de pui', 'pui', 'carne'), (r'curcan', 'curcan', 'carne'), (r'somon', 'somon', 'peste'),
 (r'pastrav', 'păstrăv', 'peste'), (r'file de cod|^cod', 'cod', 'peste'), (r'costita|coaste', 'costiță afumată', 'carne'),
 (r'albus', 'ou (albușuri)', 'lactate'), (r'^ou', 'ou', 'lactate'), (r'iaurt grecesc', 'iaurt grecesc', 'lactate'), (r'iaurt', 'iaurt', 'lactate'), (r'skyr', 'skyr', 'lactate'),
 (r'cottage', 'brânză cottage', 'lactate'), (r'lapte', 'lapte', 'lactate'), (r'tofu', 'tofu', 'lactate'), (r'hummus', 'hummus', 'conserve'),
 (r'quinoa', 'quinoa', 'cereale'), (r'bulgur', 'bulgur', 'cereale'), (r'cuscus', 'cușcuș integral', 'cereale'), (r'orez', 'orez', 'cereale'),
 (r'paste', 'paste integrale', 'cereale'), (r'tai?tei', 'tăiței integrali', 'cereale'), (r'ovaz', 'ovăz', 'cereale'), (r'faina de ovaz', 'făină de ovăz', 'cereale'),
 (r'malai', 'mălai', 'cereale'), (r'crackers', 'crackers integrali', 'cereale'), (r'lipie', 'lipie integrală', 'panificatie'), (r'pita', 'pită integrală', 'panificatie'),
 (r'paine', 'pâine integrală', 'panificatie'), (r'cartof dulce', 'cartof dulce', 'legume'), (r'cartof', 'cartofi', 'legume'),
 (r'rosii pasate|rosii pasat', 'roșii pasate', 'conserve'), (r'rosii cherry', 'roșii cherry', 'legume'), (r'^rosi', 'roșii', 'legume'),
 (r'castravete', 'castraveți', 'legume'), (r'ardei copt', 'ardei copt', 'legume'), (r'ardei', 'ardei gras', 'legume'), (r'ceapa rosie', 'ceapă roșie', 'legume'),
 (r'ceapa', 'ceapă', 'legume'), (r'morcov', 'morcovi', 'legume'), (r'dovlecel', 'dovlecei', 'legume'), (r'broccoli', 'broccoli', 'legume'),
 (r'spanac', 'spanac', 'legume'), (r'rucola', 'rucola', 'legume'), (r'salata verde|^salata$', 'salată verde', 'legume'), (r'varza', 'varză', 'legume'),
 (r'ciuperci', 'ciuperci', 'legume'), (r'vinete', 'vinete coapte', 'legume'), (r'avocado', 'avocado', 'legume'), (r'lamai|lime', None, 'legume'),
 (r'mar mic|^mar$|^1 mar', 'mere', 'legume'), (r'fructe de padure', 'fructe de pădure', 'legume'), (r'nuci', 'nuci', 'cereale'), (r'chia', 'chia', 'cereale'),
 (r'porumb', 'porumb fără zahăr', 'conserve'), (r'^apa$|puțină apă|putina apa|^apa', 'apă', 'apa'), (r'susan', 'susan', 'condimente'), (r'ulei', 'ulei de măsline', 'uleiuri'), (r'sos de soia', 'sos de soia redus în sare', 'uleiuri'), (r'mustar', 'muștar', 'uleiuri'),
 (r'untura', 'untură', 'uleiuri'), (r'pasta de rosii', 'pastă de roșii', 'conserve'), (r'ghimbir', 'ghimbir', 'condimente'),
 (r'patrunjel', 'pătrunjel', 'ierburi'), (r'marar', 'mărar', 'ierburi'), (r'menta', 'mentă', 'ierburi'), (r'busuioc', 'busuioc', 'ierburi'),
 (r'feta|telemea|branza', 'brânză', 'lactate'), (r'mozzarella|ricotta|parmezan', 'brânză', 'lactate'), (r'smantana', 'smântână', 'lactate'),
 (r'creveti', 'creveți', 'peste'), (r'file de ton|^ton proaspat', 'ton proaspăt', 'peste'), (r'somon afumat', 'somon afumat', 'peste'),
 (r'sfecla', 'sfeclă roșie fiartă', 'legume'), (r'banan', 'banane', 'legume'), (r'^para|para mica', 'pere', 'legume'), (r'pepene', 'pepene verde', 'legume'),
 (r'seminte de dovleac', 'semințe de dovleac', 'cereale'), (r'^ghimbir', 'ghimbir', 'condimente'), (r'sos de soia', 'sos de soia', 'uleiuri'),
 (r'oregano|cimbru|curry|turmeric|boia|chimen|chili|piper|sare|scortisoara|usturoi', None, 'condimente'),
]
AISLES = {'legume': 'Legume și fructe', 'ierburi': 'Ierburi proaspete', 'carne': 'Carne', 'peste': 'Pește', 'lactate': 'Lactate, ouă, tofu', 'cereale': 'Cereale, paste, semințe',
          'panificatie': 'Panificație', 'leguminoase': 'Leguminoase (fierte / conserve)', 'conserve': 'Conserve și sosuri', 'congelate': 'Congelate', 'uleiuri': 'Uleiuri și sosuri',
          'condimente': 'Condimente', 'apa': 'Apă', 'altele': 'Altele'}
SPICE = {'oregano': 'oregano', 'cimbru': 'cimbru', 'curry': 'curry', 'turmeric': 'turmeric', 'boia': 'boia', 'chimen': 'chimen', 'chili': 'chili', 'piper': 'piper', 'sare': 'sare',
         'scortisoara': 'scorțișoară', 'usturoi': 'usturoi'}

def canon(name, qty):
    f = fold(name)
    f = re.sub(r'\(.*?\)', '', f).strip()
    if re.search(r'lamai|lime', f):
        return ('lămâie' if 'lamai' in f else 'lime'), 'legume'
    for pat, c, aisle in CANON:
        if re.search(pat, f):
            if c is None:
                for k, v in SPICE.items():
                    if k in f: return v, ('legume' if k == 'usturoi' else 'condimente')
                return name, aisle
            return c, aisle
    return name.strip(), 'altele'

def parse_ing(line):
    raw = line.strip().rstrip('.')
    out = []
    # split lists like "Piper, pătrunjel, după gust"
    if re.match(r'^[A-Za-zăâîșțĂÂÎȘȚ]+(, [a-zăâîșț ]+)+$', raw) and ',' in raw and not re.search(r'\d', raw):
        parts = [p.strip() for p in raw.split(',') if p.strip() and p.strip() != 'după gust']
        return [one(p, optional=True) for p in parts]
    return [one(raw)]

def one(raw, optional=False):
    s = raw.strip()
    note = ''
    m = re.match(r'^[Zz]eama de la (½|¼|\d+(?:[.,]\d+)?) (.+)$', s)
    if m:
        q = FR.get(m.group(1)) or float(m.group(1).replace(',', '.'))
        c, a = canon(m.group(2), q)
        return dict(raw=raw, qty=q, unit='', name='suc de ' + m.group(2), canon=c, aisle=a)
    qty = None; unit = ''; name = s
    m2 = re.match(r'^(½|¼|¾|\d+(?:[.,]\d+)?)\s+(g|kg|ml|linguriță|lingurițe|lingură|linguri|felii|felie|cățel|căței)\s+(.+)$', s)
    m3 = re.match(r'^(½|¼|¾|\d+(?:[.,]\d+)?)\s+(.+)$', s)
    m4 = re.match(r'^o mână de (.+)$', s)
    if m2:
        qty = FR.get(m2.group(1)) or float(m2.group(1).replace(',', '.')); unit = UNITS[m2.group(2)]; name = m2.group(3)
    elif m4:
        qty = 1; unit = 'mână'; name = m4.group(1)
    elif m3:
        qty = FR.get(m3.group(1)) or float(m3.group(1).replace(',', '.')); name = m3.group(2)
    # "1 cartof dulce mediu (200 g)" : keep note
    pm = re.search(r'\((.*?)\)', name)
    if pm: note = pm.group(1); name = re.sub(r'\s*\(.*?\)', '', name).strip()
    c, a = canon(name, qty)
    d = dict(raw=raw, qty=qty, unit=unit, name=name, canon=c, aisle=a)
    if note: d['note'] = note
    if optional or qty is None and a in ('condimente', 'ierburi'): d['optional'] = True
    return d

PROT = [('pui', r'\bpui\b|piept de pui'), ('curcan', r'curcan'), ('somon', r'somon'), ('păstrăv', r'pastrav'), ('cod', r'\bcod\b'), ('ton', r'\bton\b'),
        ('sardine', r'sardine'), ('ou', r'\bou\b|\boua\b|\balbus'), ('tofu', r'tofu'), ('porc', r'costita|coaste|untura')]
LEG = r'naut|linte|fasole|edamame|mazare'
MEAT = r'pui|curcan|costita|coaste|untura|porc'
FISH = r'somon|pastrav|\bcod\b|\bton\b|sardine|creveti'
DAIRY = r'iaurt|skyr|cottage|lapte|\bou\b|\boua\b|albus|branza|feta|smantana|mozzarella'
COOK = r'fierb|cuptor|tigaie|prajest|incing|sotez|toast|coace|gateste|soteaz|rumene|calest|incalzeste|microunde|rumenest|conform ambalajului|hidrateaz|prepara bulgur|prepara orez'

def derive(r):
    text = fold(' '.join(r['ingredients']))
    steps = fold(' '.join(r['steps']))
    prot = [n for n, p in PROT if re.search(p, text)]
    if re.search(LEG, text): prot.append('leguminoase')
    if re.search(r'cottage|skyr|iaurt', text) and not prot: prot.append('lactate')
    meat = bool(re.search(MEAT, text)); fish = bool(re.search(FISH, text)); dairy = bool(re.search(DAIRY, text))
    diet = 'carne' if meat else 'pește' if fish else ('vegan' if not dairy else 'vegetarian')
    mins = None
    if r.get('time'):
        m = re.match(r'(\d+)', r['time']); mins = int(m.group(1)) if m else None
    return dict(proteins=prot, diet=diet, minutes=mins, nocook=not re.search(COOK, steps))

BREAKFAST = {16, 22, 48}

def categorize(r):
    t = r['title'].lower()
    if r['meal'] == 'mic dejun': return 'mic-dejun'
    if re.search(r'\b(supă|supa|ciorbă|ciorba|borș|bors|cremă de)\b', t): return 'supe'
    if re.match(r'(sandviș|sandvis|wrap|pita|lipie)', t): return 'sandvisuri'
    if re.match(r'(salată|salata|bowl)', t) or ' bowl ' in t or t.startswith('bowl'): return 'salate'
    if re.search(r'(tocăniț|tocană|tocan|curry|chili|mâncare de|varză|fasole albă cu)', t): return 'mancare-gatita'
    if r.get('nocook'): return 'gustari'
    if r['diet'] in ('carne', 'pește'): return 'carne-peste'
    return 'cereale-vegetal'

def main():
    recs = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'raw_*.json'))):
        recs += json.load(open(f))
    ex = os.path.join(ROOT, 'data', 'extra.json')
    if os.path.exists(ex): recs += json.load(open(ex))
    recs.sort(key=lambda r: r['n'])
    for r in recs:
        ings = []
        for line in r['ingredients']:
            ings += parse_ing(line)
        r['ings'] = ings
        r.update(derive(r))
        r['meal'] = 'mic dejun' if (r['n'] in BREAKFAST or r.get('cat') == 'mic-dejun') else ('desert/gustare' if False else 'prânz / cină')
        r['cat'] = r.get('cat') or categorize(r)
        r['notion'] = ('https://app.notion.com/p/' + r['id']) if r.get('id') else None
        r.setdefault('cooked', False)
        r.setdefault('pack', None); r.setdefault('benefit', None)
    json.dump(recs, open(os.path.join(ROOT, 'data', 'recipes.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump(AISLES, open(os.path.join(ROOT, 'data', 'aisles.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(recs), 'recipes')
    if '-v' in sys.argv:
        for r in recs:
            print(r['n'], r['title'], '|', r['diet'], r['proteins'], r['minutes'], 'nocook' if r['nocook'] else '')
            for i in r['ings']: print('    ', i['raw'], '->', i['qty'], i['unit'], '|', i['canon'], '|', i['aisle'])
if __name__ == '__main__': main()
