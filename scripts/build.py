#!/usr/bin/env python3
"""Construiește index.html (self-contained) din src/ + data/. Rulează: python3 scripts/build.py"""
import json, base64, pathlib, datetime
R = pathlib.Path(__file__).resolve().parent.parent
rd = lambda p: (R / p).read_text(encoding='utf-8')
recipes = json.load(open(R/'data/recipes.json', encoding='utf-8'))
fame = {n: i for i, n in enumerate(json.load(open(R/'data/fame.json')))}   # cele mai celebre preparate primele; rețetele proprii (1-50) la coada secțiunii
recipes.sort(key=lambda r: (fame.get(r['n'], 9999 if r['n'] > 50 else 99999), r['n']))
LEAN = ('steps_raw', 'kind', 'source', 'photo', 'imgSource', 'suggested', 'notion', 'id', 'benefit_src')   # date interne, nu ajung în pagină
for r in recipes:
    for k in LEAN: r.pop(k, None)
aisles = json.load(open(R/'data/aisles.json', encoding='utf-8'))
meta = {'count': len(recipes)}
css = '\n'.join(rd(f'src/{f}') for f in ['fonts.css', 'dashivo/styles.css', 'dashivo/themes.css', 'dashivo/shell.css', 'app.css', 'dashivo/standard.css'])
js = '\n'.join(rd(f'src/js/{f}') for f in sorted(p.name for p in (R/'src/js').glob('*.js')))
logo = 'data:image/png;base64,' + base64.b64encode((R/'src/dashivo/assets/logo.png').read_bytes()).decode()
logow = 'data:image/png;base64,' + base64.b64encode((R/'src/dashivo/assets/logo-white.png').read_bytes()).decode()
dj = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
i18n_dir = R/'data/i18n'
i18n_src = json.load(open(i18n_dir/'src.json', encoding='utf-8')) if (i18n_dir/'src.json').exists() else []
i18n_blobs = ''.join(f'<script type="application/json" id="i18n-{c}">{dj(json.load(open(i18n_dir/(c+".json"), encoding="utf-8")))}</script>\n' for c in ['en', 'de', 'fr', 'es', 'it'] if (i18n_dir/(c+'.json')).exists())
html = f'''<!DOCTYPE html>
<html lang="ro" data-theme="dashivo"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Rețete</title><meta name="theme-color" content="#c8000a">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTUiIGZpbGw9IiNjODAwMGEiLz48ZyBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iNC41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0xMiAzM2g0MGMwIDExLTkgMTgtMjAgMThTMTIgNDQgMTIgMzN6Ii8+PHBhdGggZD0iTTI1IDE0Yy00IDUgMyA3LTEgMTJNMzkgMTRjLTQgNSAzIDctMSAxMiIvPjwvZz48L3N2Zz4="><link rel="apple-touch-icon" href="icons/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<style>{css}</style></head><body>
<div class="app"><div class="back" id="back" onclick="closeSide()"></div><aside class="side" id="side" aria-label="Navigare principală"></aside>
<div class="main"><header class="top" id="top"></header><main id="view" tabindex="-1"></main></div></div>
<script>window.__RECIPES__={dj(recipes)};window.__AISLES__={dj(aisles)};window.__META__={dj(meta)};window.__LOGO__={dj(logo)};window.__LOGOW__={dj(logow)};window.__I18N_SRC__={dj(i18n_src)};</script>
{i18n_blobs}
<script>{js}</script></body></html>'''
(R/'index.html').write_text(html, encoding='utf-8')
(R/'.nojekyll').write_text('')
(R/'manifest.webmanifest').write_text(json.dumps({'name': 'Rețete', 'short_name': 'Rețete', 'start_url': './', 'display': 'standalone', 'background_color': '#f6f4f2', 'theme_color': '#c8000a', 'lang': 'ro',
  'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]}, ensure_ascii=False, indent=1))
ver = datetime.datetime.utcnow().strftime('%Y%m%d%H%M')
(R/'sw.js').write_text(f"""const C='dashivo-retete-{ver}';
self.addEventListener('install',e=>{{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'])));self.skipWaiting()}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()}});
self.addEventListener('fetch',e=>{{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))))}});
""")
print('index.html', round(len(html)/1024), 'KB')
