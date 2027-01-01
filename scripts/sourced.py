#!/usr/bin/env python3
"""Rețete preluate de pe site-uri publice, fiecare cu fotografia ei originală.
Intrare:  data/sourced/*.txt (rescrise în cuvinte proprii, cantități din sursă) + data/sourced/index.json (legături, autor, poză)
Ieșire:   data/extra_sourced.json + data/i18n/tr/dat_sourced.txt
Format:   #<id>|titlu RO|categorie|bucătărie|minute|porții|emoji|en|de|fr|es|it     rețetă nouă (n de la 601)
          #<id>=<n>|minute|porții[|titlu RO|en|de|fr|es|it]                       înlocuiește rețeta n (păstrează categoria și, fără titlu nou, titlul)
          I ingredient; ingredient; …
          S pas RO|en|de|fr|es|it
Prefix id: m = TheMealDB, p_ = Public Domain Recipes, n_ = NHLBI / MedlinePlus."""
import json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent; SD = R/'data/sourced'
IDX = json.load(open(SD/'index.json', encoding='utf-8'))
NMAP = json.load(open(SD/'numbers.json', encoding='utf-8')) if (SD/'numbers.json').exists() else {}   # id -> n, stabil între rulări
SITES = {'m': dict(site='TheMealDB', license='termenii TheMealDB', licenseUrl='https://www.themealdb.com/terms_of_use.php'),
         'p': dict(site='Public Domain Recipes', license='domeniu public (Unlicense)', licenseUrl='https://github.com/ronaldl29/public-domain-recipes/blob/main/LICENSE'),
         'n': dict(site='NHLBI / MedlinePlus', license='domeniu public', licenseUrl='https://medlineplus.gov/about/using/usingcontent/')}
def read():
    out = []
    for f in sorted(SD.glob('[0-9]*.txt')):
        cur = None
        for ln, l in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
            if l.startswith('#'):
                p = [x.strip() for x in l[1:].split('|')]; cur = dict(steps=[], tr=[], at=f'{f.name}:{ln}'); out.append(cur)
                if '=' in p[0]:
                    i, n = p[0].split('='); cur.update(id=i, n=int(n), rep=True, minutes=int(p[1]), serv=int(p[2]))
                    if len(p) > 3: assert len(p) == 9, (f.name, ln); cur['title'] = p[3]; cur['tr'].append(p[3:])
                else:
                    assert len(p) == 12, (f.name, ln)
                    cur.update(id=p[0], title=p[1], cat=p[2], cuisine=p[3], minutes=int(p[4]), serv=int(p[5]), icon=p[6]); cur['tr'].append([p[1]] + p[7:])
            elif l.startswith('I '): cur['ingredients'] = [x.strip() for x in l[2:].split(';') if x.strip()]
            elif l.startswith('S '):
                s = [x.strip() for x in l[2:].split('|')]; assert len(s) == 6 and all(s), (f.name, ln); cur['steps'].append(s[0]); cur['tr'].append(s)
            elif l.strip(): raise SystemExit(f'{f.name}:{ln} {l[:60]}')
    return out
def main():
    rs = read(); ids = [r['id'] for r in rs]; assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
    nxt = max([600] + list(NMAP.values())) + 1; recs, rep, tr = [], {}, []
    for r in rs:
        ix = IDX[r['id']]; s = SITES[r['id'][0]]
        src = dict(s, page=ix['page'], orig=ix.get('orig'), author=ix.get('author'), est=ix.get('est', True))
        d = dict(time=f"{r['minutes']} minute", servings=str(r['serv']), ingredients=r['ingredients'], steps=r['steps'], img=ix['img'], imgSource=None, source=src, suggested=False, photo=None)
        tr += r['tr']
        if r.get('rep'): rep[r['n']] = dict(d, **({'title': r['title']} if 'title' in r else {})); continue
        if r['id'] not in NMAP: NMAP[r['id']] = nxt; nxt += 1
        recs.append(dict(n=NMAP[r['id']], id=None, title=r['title'], icon=r['icon'], cat=r['cat'], cuisine=r['cuisine'], kind=None, **d))
    json.dump(NMAP, open(SD/'numbers.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(recs, open(R/'data/extra_sourced.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(rep, open(SD/'replace.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    (R/'data/i18n/tr/dat_sourced.txt').write_text('\n'.join('|'.join(t) for t in tr) + '\n', encoding='utf-8')
    # traducerile vechi ale rețetelor înlocuite nu mai corespund textului: se scot
    for f in sorted((R/'data/i18n/tr').glob('steps_*.txt')) + sorted((R/'data/i18n/tr').glob('titles_*.txt')):
        bad = {n for n, d in rep.items() if f.name.startswith('steps') or 'title' in d}
        L = f.read_text(encoding='utf-8').split('\n'); K = [l for l in L if not l.strip() or int(l.split('|')[0].split('.')[0]) not in bad]
        if K != L: f.write_text('\n'.join(K), encoding='utf-8')
    print(len(recs), 'rețete noi cu sursă,', len(rep), 'înlocuite cu varianta din sursă')
if __name__ == '__main__': main()
