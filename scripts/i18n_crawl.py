#!/usr/bin/env python3
"""Parcurge site-ul într-un browser (Playwright) și adună toate textele afișate.
  python3 scripts/i18n_crawl.py ro  data/i18n/crawl_ro.json     -> texte sursă (română)
  python3 scripts/i18n_crawl.py en  /tmp/left_en.json           -> texte rămase netraduse (verificare acoperire)
Cheia fiecărui text are numerele înlocuite cu {0}, {1}… (șabloane)."""
import asyncio, json, re, sys, pathlib
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parent.parent
LANG, OUT = sys.argv[1], sys.argv[2]
URL = 'file://' + str(R / 'index.html')
NUMRE = re.compile(r'\d*[¼½¾]|\d+(?:[.,]\d+)?')
COLLECT = """() => { const out = new Set();
 const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
 while ((n = w.nextNode())) { const p = n.parentNode; if (/^(SCRIPT|STYLE)$/.test(p.nodeName)) continue; if (p.closest && p.closest('.notr')) continue; const t = n.nodeValue.trim(); if (t) out.add(t); }
 document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(e => { if (e.closest('.notr')) return; for (const a of ['title', 'placeholder', 'aria-label']) { const v = e.getAttribute(a); if (v && v.trim()) out.add(v.trim()); } });
 document.querySelectorAll('datalist option').forEach(o => out.add(o.value));
 return [...out]; }"""
CLICKABLE = """() => { const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none'; };
 const sel = '.cook button, .modal button, .dlg button, button, a[href^="#"], [role=button], summary, label.sw, .chip';
 const seen = new Set(), res = []; document.querySelectorAll(sel).forEach(e => { if (!vis(e) || e.disabled) return; if (e.closest('#langBtn,.lang-wrap')) return;
   const sig = e.tagName + '|' + (e.getAttribute('aria-label') || '') + '|' + (e.textContent || '').trim().slice(0, 40) + '|' + (e.getAttribute('href') || ''); if (seen.has(sig)) return; seen.add(sig);
   if (e.getAttribute('target') === '_blank') return; res.push(sig); }); return res; }"""
CLICK_BY_SIG = """(sig) => { const sel = '.cook button, .modal button, .dlg button, button, a[href^="#"], [role=button], summary, label.sw, .chip';
 for (const e of document.querySelectorAll(sel)) { if (e.closest('#langBtn,.lang-wrap') || e.disabled) continue;
   const s = e.tagName + '|' + (e.getAttribute('aria-label') || '') + '|' + (e.textContent || '').trim().slice(0, 40) + '|' + (e.getAttribute('href') || '');
   if (s === sig) { e.scrollIntoView({ block: 'center' }); e.click(); return true; } } return false; }"""
SEED = """() => { const ids = DATA.map(r => r.n); const pick = k => ids.filter((_, i) => i % k === 0);
 pick(37).forEach(n => S.fav[n] = true); pick(41).forEach((n, i) => S.rating[n] = 1 + i % 5);
 const t = new Date(); const ymd = d => d.toISOString().slice(0, 10);
 pick(29).slice(0, 12).forEach((n, i) => { const d = new Date(t); d.setDate(t.getDate() - i * 3); S.log.push({ id: n, date: ymd(d), note: i % 3 ? '' : 'Mi-a ieșit bine' }); });
 pick(53).slice(0, 4).forEach((n, i) => { S.cart[n] = 1 + i; }); S.extra = [{ id: 'x1', t: 'Pâine', done: false }, { id: 'x2', t: 'Detergent', done: true }];
 save(); }"""

def tpl(s):
    nums = []
    k = NUMRE.sub(lambda m: (nums.append(m.group(0)), '{%d}' % (len(nums) - 1))[1], s)
    return k

async def main():
    found = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for vp in ([(1280, 900)] if LANG == 'ro' else [(1280, 900), (390, 844)]):
            ctx = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, accept_downloads=True)
            await ctx.add_init_script("localStorage.setItem('dashivo-lang','%s')" % LANG)
            pg = await ctx.new_page(); errs = []
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(500)
            await pg.evaluate(SEED); await pg.reload(); await pg.wait_for_timeout(500)
            async def grab():
                for t in await pg.evaluate(COLLECT):
                    found.setdefault(t, 0); found[t] += 1
            routes = ['', 'retete', 'retete?s=supe', 'saptamana', 'cumparaturi', 'frigider', 'jurnal', 'statistici', 'setari']
            ids = await pg.evaluate("DATA.filter((r,i)=>i%25===0).map(r=>r.n)")
            routes += ['reteta/%d' % n for n in ids] + ['reteta/%d' % (await pg.evaluate("DATA[3].n"))]
            for ri, route in enumerate(routes):
                heavy = not route.startswith('reteta')
                await pg.evaluate("location.hash='#/%s'" % route); await pg.wait_for_timeout(350); await grab()
                if route == 'retete':
                    for q in ['zzzz', 'pui', '']:
                        try:
                            await pg.fill('input[type=search], input.search, #q', q, timeout=800)
                        except Exception: pass
                        await pg.wait_for_timeout(200); await grab()
                done, budget = set(), 70 if heavy else 14
                for _ in range(budget):
                    sigs = await pg.evaluate(CLICKABLE)
                    todo = [s for s in sigs if s not in done]
                    if not todo: break
                    s = todo[0]; done.add(s)
                    try: await pg.evaluate(CLICK_BY_SIG, s)
                    except Exception: pass
                    await pg.wait_for_timeout(140); await grab()
                    if await pg.evaluate("!!document.querySelector('.cook')"):
                        for _k in range(14):
                            try: await pg.keyboard.press('ArrowRight')
                            except Exception: pass
                            await pg.wait_for_timeout(60); await grab()
                        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
                    cur = await pg.evaluate("location.hash")
                    if cur != '#/' + route:
                        await pg.evaluate("location.hash='#/%s'" % route); await pg.wait_for_timeout(250); await grab()
                    if route == 'setari' and 'reset' in s.lower(): await pg.evaluate(SEED)
                await grab()
            # stări speciale: palette, plan generat, toast-uri
            await pg.evaluate("location.hash='#/'"); await pg.keyboard.press('/'); await pg.wait_for_timeout(250); await grab()
            for ch in 'pui':
                await pg.keyboard.type(ch); await pg.wait_for_timeout(120)
            await grab(); await pg.keyboard.press('Escape')
            print(vp, 'erori JS:', errs[:3])
            await ctx.close()
        await b.close()
    keys = {}
    for t, c in found.items():
        if LANG == 'ro':
            keys.setdefault(tpl(t) if re.search(r'[A-Za-zĂÂÎȘȚăâîșț]', t) else None, []).append(t)
        else:
            keys[t] = [t]
    keys.pop(None, None)
    json.dump({k: v[:3] for k, v in keys.items()}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(keys), 'texte distincte ->', OUT)
asyncio.run(main())
