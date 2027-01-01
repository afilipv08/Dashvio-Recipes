#!/usr/bin/env python3
"""data/new_classics.txt → data/extra_classics.json + traduceri (dat_classics.txt).
Format: #n|titlu|secțiune|bucătărie|minute|porții|emoji|en|de|fr|es|it   ·   I ingrediente separate cu ;   ·   S ro|en|de|fr|es|it"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
out, tr = [], []
for l in (R/'data/new_classics.txt').read_text(encoding='utf-8').split('\n'):
    if not l.strip(): continue
    if l[0] == '#':
        p = l[1:].split('|'); assert len(p) == 12, l
        r = dict(n=int(p[0]), title=p[1], cat=p[2], cuisine=p[3], time=p[4] + ' minute', servings=int(p[5]), icon=p[6], ingredients=[], steps=[], suggested=True, cooked=False); out.append(r)
        tr.append(p[1] + '|' + '|'.join(p[7:]))
    elif l[:2] == 'I ': r['ingredients'] = [x.strip() for x in l[2:].split(';')]
    elif l[:2] == 'S ':
        p = l[2:].split('|'); assert len(p) == 6, l
        r['steps'].append(p[0]); tr.append('|'.join(p))
json.dump(out, open(R/'data/extra_classics.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
(R/'data/i18n/tr/dat_classics.txt').write_text('\n'.join(tr) + '\n', encoding='utf-8'); print(len(out), 'clasice,', len(tr), 'traduceri')
