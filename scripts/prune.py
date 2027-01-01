#!/usr/bin/env python3
"""Șterge definitiv rețete din datele-sursă (raw_*, extra*.json, photos.json, traduceri).
  python3 scripts/prune.py --nophoto 10 20 39   → toate cele fără fotografie + numerele date"""
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent; D = R/'data'
ph = json.load(open(D/'photos.json', encoding='utf-8')); files = sorted(D.glob('raw_*.json')) + sorted(f for f in D.glob('extra*.json') if f.name != 'extra_sourced.json')
dele = {int(a) for a in sys.argv[1:] if a.isdigit()}; tot = 0
for f in files:
    rs = json.load(open(f, encoding='utf-8'))
    if '--nophoto' in sys.argv: dele |= {r['n'] for r in rs if not r.get('img') and str(r['n']) not in ph}
    keep = [r for r in rs if r['n'] not in dele]
    if len(keep) != len(rs): tot += len(rs) - len(keep); json.dump(keep, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump({k: v for k, v in ph.items() if int(k) not in dele}, open(D/'photos.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for f in sorted((D/'i18n/tr').glob('titles_*.txt')) + sorted((D/'i18n/tr').glob('steps_*.txt')):
    L = f.read_text(encoding='utf-8').split('\n'); K = [l for l in L if not l.strip() or int(l.split('|')[0].split('.')[0]) not in dele]
    if K != L: f.write_text('\n'.join(K), encoding='utf-8')
print(tot, 'rețete șterse definitiv')
