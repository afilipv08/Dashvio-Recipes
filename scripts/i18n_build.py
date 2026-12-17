#!/usr/bin/env python3
"""Compilează traducerile din data/i18n/tr/*.txt în data/i18n/src.json + <limbă>.json (tablouri aliniate).
Formate (câmpuri separate prin |, ordinea limbilor: en de fr es it):
  dat_*.txt     text_român|en|de|fr|es|it
  ui_*.txt      nr_linie_în_src_ui.txt|en|de|fr|es|it
  titles_*.txt  n|en|de|fr|es|it            steps_*.txt  n.k|en|de|fr|es|it
Raportează ce lipsește (sursă fără traducere) cu: python3 scripts/i18n_build.py --report"""
import json, re, sys, pathlib, collections
R = pathlib.Path(__file__).resolve().parent.parent; D = R/'data/i18n'
LANGS = ['en', 'de', 'fr', 'es', 'it']
rd = lambda n: (D/n).read_text(encoding='utf-8').split('\n')
ui = [l for l in rd('src_ui.txt') if l]
dat = [l for l in rd('src_dat.txt') if l]
titles = dict(l.split('\t', 1) for l in rd('src_titles.tsv') if l)
steps = dict(l.split('\t', 1) for l in rd('src_steps.tsv') if l)
out = collections.OrderedDict(); bad = []
def put(src, vals, where):
    if len(vals) != 5 or not all(v.strip() for v in vals): bad.append((where, src[:40], len(vals))); return
    out[src] = [v.strip() for v in vals]
for f in sorted((D/'tr').glob('*.txt')):
    kind = f.name.split('_')[0]
    for ln, line in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
        if not line.strip(): continue
        p = line.split('|')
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
srcs = list(out)
json.dump(srcs, open(D/'src.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for i, L in enumerate(LANGS):
    json.dump([out[s][i] for s in srcs], open(D/(L + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(srcs), 'texte traduse;', len(bad), 'linii cu probleme', bad[:8])
if '--report' in sys.argv:
    miss = {'dat': [s for s in dat if s not in out], 'ui': [s for s in ui if s not in out],
            'titluri': [t for t in titles.values() if t not in out], 'pași': [s for s in steps.values() if s not in out]}
    for k, v in miss.items(): print(k, 'fără traducere:', len(v), v[:6] if k != 'dat' else v[:60])
