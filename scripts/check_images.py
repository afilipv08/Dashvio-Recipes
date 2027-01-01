#!/usr/bin/env python3
"""Verifică dacă fiecare fotografie se încarcă. Wikimedia răspunde cu 429 la multe cereri, deci pozele de acolo nu se testează implicit (--all)."""
import json, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
R = pathlib.Path(__file__).resolve().parent.parent; rs = json.load(open(R/'data/recipes.json', encoding='utf-8'))
def chk(r):
    u = r['img']
    if not u.startswith('http'): return (r['n'], r['title'], u, 'ok' if (R/u).stat().st_size > 3000 else 'fișier mic')
    if r.get('photo') and '--all' not in sys.argv: return (r['n'], r['title'], u, 'sărit')
    o = subprocess.run(['curl', '-sL', '-m', '25', '-o', '/dev/null', '-w', '%{http_code} %{content_type}', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36', u], capture_output=True, text=True).stdout
    return (r['n'], r['title'], u, 'ok' if o.startswith('200 image') else o)
with ThreadPoolExecutor(6) as ex: res = list(ex.map(chk, rs))
for s in ('ok', 'sărit'): print(s, sum(x[3] == s for x in res))
for x in res:
    if x[3] not in ('ok', 'sărit'): print('PROBLEMĂ', *x)
