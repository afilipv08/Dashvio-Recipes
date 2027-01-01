#!/usr/bin/env python3
"""Pregătește listele sursă (română) pentru traduceri în data/i18n/:
  src_dat.txt     etichete din date (ingrediente, canon, bucătării, dietă, unități…)
  src_titles.tsv  n<TAB>titlu            src_steps.tsv  n.k<TAB>pas
  src_ui.txt      texte de interfață (din parcurs + literale), fără ce e deja în date
Rulează după i18n_crawl.py ro și i18n_literals.py."""
import json, re, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent; D = R/'data/i18n'
r = json.load(open(R/'data/recipes.json', encoding='utf-8')); al = json.load(open(R/'data/aisles.json', encoding='utf-8'))
NUM = re.compile(r'\d*[¼½¾]|\d+(?:[.,]\d+)?')
def tpl(s):
    n = []; return NUM.sub(lambda m: (n.append(1), '{%d}' % (len(n)-1))[1], s)
UNITS = ['linguriță', 'lingurițe', 'lingură', 'linguri', 'cățel', 'căței', 'felie', 'felii', 'vârf', 'mână', 'mâini', 'buc', 'kg', 'ml', 'g', 'l']
dat = {}  # șir -> grup
def add(g, s):
    if s and isinstance(s, str) and s.strip(): dat.setdefault(s.strip(), g)
for x in r:
    for i in x['ings']:
        add('nume', tpl(i['name']) if re.search(r'\d', i['name']) else i['name']); add('canon', tpl(i['canon']) if re.search(r'\d', i['canon']) else i['canon']); add('nota', i.get('note'))
    for k in ('cuisine', 'kind', 'meal', 'diet', 'level', 'benefit', 'pack', 'time'):
        add(k, tpl(x[k]) if k == 'time' and x.get(k) else x.get(k))
    for f in x['flags']: add('flag', f)
    for f in x['methods']: add('metoda', f)
    for f in x['proteins']: add('proteina', f)
for v in al.values(): add('raion', v)
for u in UNITS: add('unitate', u)
add('unitate', 'buc')
data_all = set(dat) | {x['title'] for x in r} | {s for x in r for s in x['steps']} | {i for x in r for i in x['ingredients']}
low = lambda s: s[:1].lower() + s[1:]
data_t = {tpl(x) for x in data_all}|set(dat)
def isdata(k):
    if k in data_all or low(k) in data_all or k in data_t or low(k) in data_t: return True
    t = tpl(k)
    if t in data_all or low(t) in data_all or tpl(low(k)) in data_all: return True
    if tpl(k) != k:
        for d in data_all:
            pass
    m = re.match(r'^(\d*[¼½¾]|\d+(?:[.,]\d+)?|\{\d+\})\s*(×\s*)?(.*)$', k)
    if m:
        rest = m.group(3)
        um = re.match('^(%s)\\s+(.*)$' % '|'.join(UNITS), rest)
        if um: rest = um.group(2)
        nm = re.match(r'^(.*?)\s*\(([^)]*)\)$', rest)
        if nm: rest = nm.group(1)
        if rest in dat or low(rest) in dat: return True
    for sep in (' · ', ' — '):
        if sep in k:
            parts = k.split(sep)
            if all(isdata(p) or not re.search('[A-Za-zăâîșț]{3}', p) for p in parts): return True
    return False
# --- date
order = ['unitate','level','diet','meal','kind','proteina','metoda','flag','raion','time','nota','benefit','pack','cuisine','canon','nume']
names = sorted(dat, key=lambda s: (order.index(dat[s]), s.lower()))
(D/'src_dat.txt').write_text('\n'.join(names)+'\n', encoding='utf-8')
(D/'src_dat_groups.json').write_text(json.dumps(dat, ensure_ascii=False), encoding='utf-8')
(D/'src_titles.tsv').write_text(''.join('%d\t%s\n' % (x['n'], x['title']) for x in r), encoding='utf-8')
(D/'src_steps.tsv').write_text(''.join('%d.%d\t%s\n' % (x['n'], k, s) for x in r for k, s in enumerate(x.get('steps_raw') or x['steps'])), encoding='utf-8')
if '--data' in sys.argv: print('dat', len(names), 'titluri', len(r)); raise SystemExit   # doar datele: src_ui.txt are linii numerotate, nu se regenerează
# --- UI
crawl = json.load(open(D/'crawl_ro.json', encoding='utf-8')); lit = json.load(open(D/'literals_ro.json', encoding='utf-8'))
months = 'ianuarie|februarie|martie|aprilie|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie'
seed = {'Pâine', 'Detergent', 'Mi-a ieșit bine', 'Test salvat'}
EMO = re.compile(r'^[\U0001F000-\U0001FFFF\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF\uFE0F\u200D♥★☆✓✕✗⚡➕➖▶▼▲●○◀]+\s+')
def renum(s):
    c = [0]
    return re.sub(r'\{\d+\}', lambda m: (c.__setitem__(0, c[0]+1), '{%d}' % (c[0]-1))[1], s)
def atoms(s):
    return [renum(a) for a in atoms0(s)]
def atoms0(s):
    s = s.strip(); s = EMO.sub('', s)
    if not s: return []
    for sep in (' · ', ' — '):
        if sep in s: return [a for p in s.split(sep) for a in atoms0(p)]
    m = re.match(r'^([^():]{1,40}): (.+)$', s)
    if m and len(m.group(1).split()) <= 4: return atoms0(m.group(1)) + atoms0(m.group(2))
    if s.endswith(':'): return atoms0(s[:-1])
    if s.startswith('↳ '): return atoms0(s[2:])
    return [s]
tfre = []
for L in lit:
    if re.search(r'\{\d\}', L) and len(L) > 25:
        tfre.append(re.compile('^' + re.sub(r'\\\{\d\\\}', '.+?', re.escape(L))))
def composed(s):
    return s not in lit and any(x.match(s) for x in tfre)
ui, seen = [], set()
for s0 in list(crawl) + list(lit):
  for s in atoms(s0):
    if s in seen or s in seed or isdata(s) or composed(s): continue
    if not re.search('[A-Za-zăâîșțĂÂÎȘȚ]{2}', NUM.sub('', s)): continue
    if re.search(months, s) and len(s) < 40 and re.search(r'\{\d\}', s): continue
    if re.fullmatch(r'„[^”]*”', s) or re.fullmatch(r'(Lun|Mar|Mie|Joi|Vin|Sâm|Dum) \{\d\}', s): continue
    if re.fullmatch(months, s) or re.search(r'\{\d\} (ian|feb|mar|apr|mai|iun|iul|aug|sep|oct|nov|dec)\b', s): continue
    if re.fullmatch(r'(Luni|Marți|Miercuri|Joi|Vineri|Sâmbătă|Duminică|Lun|Mar|Mie|Vin|Sâm|Dum)(, \{\d\} \w+)?(: \{0\})?', s): continue
    seen.add(s); ui.append(s)
(D/'src_ui.txt').write_text('\n'.join(ui)+'\n', encoding='utf-8')
print('dat', len(names), 'titluri', len(r), 'pași', sum(len(x['steps']) for x in r), 'ui', len(ui))
