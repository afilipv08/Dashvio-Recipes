#!/usr/bin/env python3
"""Compilează traducerile din data/i18n/tr/*.txt în data/i18n/src.json + <limbă>.json (tablouri aliniate).
Formate (câmpuri separate prin |, ordinea limbilor: en de fr es it):
  dat_*.txt     text_român|en|de|fr|es|it
  ui_*.txt      nr_linie_în_src_ui.txt|en|de|fr|es|it
  titles_*.txt  n|en|de|fr|es|it            steps_*.txt  n.k|en|de|fr|es|it
Raportează ce lipsește (sursă fără traducere) cu: python3 scripts/i18n_build.py --report"""
import json, re, sys, pathlib, collections
from steps import split as split_step
R = pathlib.Path(__file__).resolve().parent.parent; D = R/'data/i18n'
LANGS = ['en', 'de', 'fr', 'es', 'it']
rd = lambda n: (D/n).read_text(encoding='utf-8').split('\n')
ui = [l for l in rd('src_ui.txt') if l]
dat = [l for l in rd('src_dat.txt') if l]
titles = dict(l.split('\t', 1) for l in rd('src_titles.tsv') if l)
steps = dict(l.split('\t', 1) for l in rd('src_steps.tsv') if l)
out = collections.OrderedDict(); bad = []
EXC = {str(n) for n in json.load(open(R/'data/exclude.json'))}   # rețete scoase de pe site: traducerile lor se sar
RCP = json.load(open(R/'data/recipes.json', encoding='utf-8')); USED = set(dat) | set(titles.values()) | set(steps.values())
def put(src, vals, where):
    if len(vals) != 5 or not all(v.strip() for v in vals): bad.append((where, src[:40], len(vals))); return
    out[src] = [v.strip() for v in vals]
for f in sorted((D/'tr').glob('*.txt')):
    kind = f.name.split('_')[0]
    for ln, line in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
        if not line.strip(): continue
        p = line.split('|')
        if kind in ('titles', 'steps') and p[0].split('.')[0] in EXC: continue
        if f.name == 'dat_sourced.txt' and p[0] not in USED: continue
        if kind == 'dat': put(p[0], p[1:], f.name + ':%d' % ln)
        elif kind == 'ui':
            try: put(ui[int(p[0]) - 1], p[1:], f.name + ':%d' % ln)
            except (ValueError, IndexError): bad.append((f.name + ':%d' % ln, p[0], 0))
        elif kind == 'titles':
            if p[0] in titles: put(titles[p[0]], p[1:], f.name + ':%d' % ln)
            else: bad.append((f.name, p[0], 0))
        elif kind == 'steps':
            if p[0] in steps: put(steps[p[0]], p[1:], f.name + ':%d' % ln)
            else: bad.append((f.name, p[0], 0))
# pașii sunt afișați câte o propoziție: se adaugă și traducerea fiecărei propoziții
for s, vals in list(out.items()):
    a = split_step(s)
    if len(a) < 2: continue
    b = [split_step(v) for v in vals]
    if all(len(x) == len(a) for x in b):
        for i, x in enumerate(a): out.setdefault(x, [y[i] for y in b])
    elif s in set(steps.values()) or s in {q for r in json.load(open(R/'data/recipes.json', encoding='utf-8')) for q in r.get('steps_raw', [])}: bad.append(('propoziții', s[:60], [len(a)] + [len(x) for x in b]))
srcs = [s for s in out if not re.search(r'Notion|Claude|Wikimedia|NHLBI|Public Domain', s)]   # texte vechi despre origine, scoase din site
json.dump(srcs, open(D/'src.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for i, L in enumerate(LANGS):
    json.dump([out[s][i] for s in srcs], open(D/(L + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(srcs), 'texte traduse;', len(bad), 'linii cu probleme', bad[:8])
if '--report' in sys.argv:
    miss = {'dat': [s for s in dat if s not in out], 'ui': [s for s in ui if s not in out],
            'titluri': [t for t in titles.values() if t not in out], 'pași': [s for s in steps.values() if s not in out]}
    for k, v in miss.items(): print(k, 'fără traducere:', len(v), v[:6] if k != 'dat' else v[:60])
