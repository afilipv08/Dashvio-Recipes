'use strict';
/* ================= Pagini: Planificator · Cumpărături · Frigider · Jurnal · Statistici · Setări ================= */
let planWeekOff = 0;
const weekKey = off => ymd(addDays(mondayOf(new Date()), off * 7));
function planGet(wk, di, slot) { return ((S.plan[wk] || {})[di] || {})[slot]; }
function planSet(wk, di, slot, id) {
  S.plan[wk] = S.plan[wk] || {}; S.plan[wk][di] = S.plan[wk][di] || {};
  if (id) S.plan[wk][di][slot] = id; else delete S.plan[wk][di][slot];
  save();
}
function pickRecipe(title, preferMeal, onPick) {
  const back = h('div', { class: 'back on' }), list = h('div', { class: 'res' });
  const close = () => { back.remove(); box.remove(); };
  const inp = h('input', { type: 'search', placeholder: 'Caută o rețetă…', 'aria-label': 'Caută', oninput: () => draw() });
  const draw = () => {
    const q = fold(inp.value.trim()); list.replaceChildren();
    const items = pool().filter(r => !q || fold(r.title + ' ' + r.ingredients.join(' ')).includes(q)).sort((a, b) => (preferMeal ? (b.meal === preferMeal) - (a.meal === preferMeal) : 0) || a.n - b.n);
    if (!items.length) list.append(h('div', { class: 'empty' }, 'Nimic găsit'));
    items.forEach(r => list.append(h('div', { class: 'it', onclick: () => { close(); onPick(r.n); } }, thumb(r, 'sm'), h('div', {}, h('b', {}, pad(r.n) + ' · ' + r.title), h('div', { class: 'muted', style: { fontSize: '12px' } }, DIETS[r.diet] + (r.minutes ? ' · ' + r.minutes + ' min' : ''))), h('small', {}, isCooked(r) ? '✓ gătită' : ''))));
  };
  const box = h('div', { class: 'modal on pal' }, h('div', { class: 'pal-t' }, title), inp, list);
  back.onclick = close; box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); document.body.append(back, box); draw(); inp.focus();
}
function addToPlanPrompt(r) {
  const back = h('div', { class: 'back on' }), close = () => { back.remove(); box.remove(); };
  const wk = weekKey(planWeekOff), mon = parseYmd(wk);
  let sel = Math.max(0, Math.min(6, (new Date().getDay() + 6) % 7)), slot = r.meal === 'mic dejun' ? 'b' : 'l';
  const daySeg = h('div', { class: 'seg wrap' }), slotSeg = h('div', { class: 'seg' });
  const draw = () => {
    daySeg.replaceChildren(RO_DAYS_S.map((d, i) => h('button', { class: sel === i ? 'on' : '', onclick: () => { sel = i; draw(); } }, d + ' ' + addDays(mon, i).getDate())));
    slotSeg.replaceChildren(SLOTS.map(([k, l]) => h('button', { class: slot === k ? 'on' : '', onclick: () => { slot = k; draw(); } }, l)));
  };
  const box = h('div', { class: 'modal on dlg' }, h('div', { class: 'dlg-b' }, h('h3', {}, 'Pune în plan'), h('p', { class: 'muted' }, tf('{0} · săptămâna din {1}', r.title, fmtDay(mon))), daySeg, h('div', { style: { height: '10px' } }), slotSeg,
    h('div', { class: 'row', style: { justifyContent: 'flex-end', marginTop: '16px' } }, h('button', { class: 'btn ghost', onclick: close }, 'Anulează'), h('button', { class: 'btn pri', onclick: () => { planSet(wk, sel, slot, r.n); close(); toast('Pus în plan: ' + RO_DAYS[sel] + ' · ' + SLOTS.find(x => x[0] === slot)[1], { label: 'Planificator', fn: () => go('saptamana') }); } }, 'Adaugă'))));
  back.onclick = close; document.body.append(back, box); draw();
}
function autoPlan(wk, weekdaysOnly, overwrite) {
  const plan = S.plan[wk] = S.plan[wk] || {}; const used = new Set(); let lastProt = null;
  Object.values(plan).forEach(d => Object.values(d).forEach(id => used.add(id)));
  const bf = pool().filter(r => r.meal === 'mic dejun'), main = mealPool().filter(r => r.meal !== 'mic dejun');
  const pick = (arr, seed) => {
    let c = arr.filter(r => !used.has(r.n) && r.proteins[0] !== lastProt);
    if (!c.length) c = arr.filter(r => !used.has(r.n)); if (!c.length) c = arr; if (!c.length) return null;
    c.sort((a, b) => (isCooked(a) - isCooked(b)) || (hashStr(a.title + seed) - hashStr(b.title + seed)));
    const r = c[Math.floor(Math.random() * Math.min(4, c.length))]; used.add(r.n); lastProt = r.proteins[0] || null; return r;
  };
  for (let i = 0; i < (weekdaysOnly ? 5 : 7); i++) {
    plan[i] = plan[i] || {};
    for (const [k] of SLOTS) { if (plan[i][k] && !overwrite) continue; const r = pick(k === 'b' ? bf : main, wk + i + k); if (r) plan[i][k] = r.n; }
  }
  save();
}
function planRecipes(wk) { const ids = []; Object.values(S.plan[wk] || {}).forEach(d => Object.values(d).forEach(id => ids.push(id))); return ids; }
function pagePlan() {
  const el = h('div', { class: 'page' }), wk = weekKey(planWeekOff), mon = parseYmd(wk), plan = S.plan[wk] || {}, today = todayStr();
  const ids = planRecipes(wk), rs = ids.map(i => BY_ID.get(i)).filter(Boolean), mins = rs.reduce((a, r) => a + (r.minutes || 0), 0);
  const rerender = () => { const y = scrollY; mount(pagePlan()); scrollTo(0, y); };
  el.append(h('div', { class: 'card tools-r' }, h('div', { class: 'row' },
    h('button', { class: 'btn', 'aria-label': 'Săptămâna anterioară', onclick: () => { planWeekOff--; rerender(); } }, ic('left')), h('b', { class: 'wk-t' }, fmtDay(mon) + ' – ' + fmtDay(addDays(mon, 6))), h('button', { class: 'btn', 'aria-label': 'Săptămâna următoare', onclick: () => { planWeekOff++; rerender(); } }, ic('right')),
    planWeekOff ? h('button', { class: 'btn ghost sm', onclick: () => { planWeekOff = 0; rerender(); } }, 'Săptămâna aceasta') : null, h('span', { class: 'sp' }),
    h('button', { class: 'btn pri', onclick: () => { autoPlan(wk, true, false); rerender(); toast('Plan completat pentru zilele lucrătoare'); } }, ic('wand'), 'Completează automat'),
    h('button', { class: 'btn', onclick: () => { autoPlan(wk, false, false); rerender(); } }, 'Toată săptămâna'),
    h('button', { class: 'btn danger', onclick: async () => { if (await ask('Ștergi tot planul din săptămâna aceasta?', 'Șterge')) { delete S.plan[wk]; save(); rerender(); } } }, ic('trash'), 'Golește')),
    h('div', { class: 'row sum-r' }, h('span', { class: 'badge' }, rs.length + ' mese planificate'), h('span', { class: 'badge', style: { '--c': 'var(--info)' } }, ic('clock', 12), mins + ' min de gătit'),
      ['pește', 'carne', 'vegan'].map(d => { const n = rs.filter(r => r.diet === d || (d === 'vegan' && r.diet === 'vegetarian')).length; return n ? h('span', { class: 'badge', style: { '--c': 'var(--good)' } }, (d === 'vegan' ? 'vegetal' : d) + ' × ' + n) : null; }),
      h('span', { class: 'sp' }), h('button', { class: 'btn sm', disabled: !rs.length, onclick: () => { [...new Set(ids)].filter(i => BY_ID.has(i)).forEach(i => { if (!S.cart[i]) S.cart[i] = BY_ID.get(i).servings || 1; }); save(); updateBadges(); toast('Planul a fost adăugat în lista de cumpărături', { label: 'Deschide', fn: () => go('cumparaturi') }); } }, ic('cart', 14), 'Planul → lista de cumpărături'))));
  el.append(h('div', { class: 'mt' }, impact(rs.length ? ('planul are ' + rs.length + ' mese și ' + mins + ' min de gătit în total (≈ ' + Math.round(mins / 7) + ' min/zi). Dacă o zi iese încărcată, schimbă o masă cu una fără foc din secțiunea Salate sau Sandvișuri.') : 'cu un plan complet generezi dintr-un click lista de cumpărături, deci cumperi o singură dată și nu arunci mâncare.')));
  const grid = h('div', { class: 'plan-g mt' });
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), isT = ymd(d) === today;
    grid.append(h('div', { class: 'card plan-d' + (isT ? ' today' : '') }, h('div', { class: 'pd-h' }, h('b', {}, RO_DAYS[i]), h('span', {}, d.getDate() + ' ' + RO_MONTHS[d.getMonth()].slice(0, 3))),
      SLOTS.map(([k, lab, em]) => { const id = (plan[i] || {})[k], r = BY_ID.get(id);
        return h('div', { class: 'slot' + (r ? ' full' : '') }, h('div', { class: 'sl-l' }, em + ' ' + lab),
          r ? h('div', { class: 'sl-r' }, h('a', { href: '#/reteta/' + r.n }, thumb(r, 'sm'), h('span', {}, r.title)), h('div', { class: 'sl-a' }, h('button', { class: 'ib sm', title: 'Schimbă', 'aria-label': 'Schimbă', onclick: () => pickRecipe(lab + ' · ' + RO_DAYS[i], k === 'b' ? 'mic dejun' : 'prânz / cină', n => { planSet(wk, i, k, n); rerender(); }) }, ic('shuffle', 13)), h('button', { class: 'ib sm', title: 'Gătită', 'aria-label': 'Marchează gătită', onclick: () => { logCook(r, ymd(d)); toast('Notat în jurnal'); } }, ic('check', 13)), h('button', { class: 'ib sm', title: 'Scoate', 'aria-label': 'Scoate', onclick: () => { planSet(wk, i, k, null); rerender(); } }, ic('x', 13))))
            : h('button', { class: 'slot-add', onclick: () => pickRecipe(lab + ' · ' + RO_DAYS[i], k === 'b' ? 'mic dejun' : 'prânz / cină', n => { planSet(wk, i, k, n); rerender(); }) }, ic('plus', 15), 'Adaugă'));
      })));
  }
  el.append(grid);
  return { title: 'Planificator săptămânal', sub: 'Planifică mesele, apoi generează lista de cumpărături', el };
}

/* ---------- lista de cumpărături ---------- */
const STAPLE_AISLES = new Set(['condimente', 'apa']), STAPLE_CANON = new Set(['ulei de măsline', 'sare', 'piper', 'apă']);
const isStaple = c => STAPLE_CANON.has(c.canon || c) || STAPLE_AISLES.has(c.aisle);
function buildList() {
  const m = new Map();
  Object.entries(S.cart).forEach(([id, sv]) => {
    const r = BY_ID.get(+id); if (!r) return; const f = sv / (r.servings || 1);
    r.ings.forEach(i => { if (i.aisle === 'apa') return;
      let e = m.get(i.canon); if (!e) { e = { canon: i.canon, aisle: i.aisle, units: new Map(), noQty: false, from: [], allOpt: true }; m.set(i.canon, e); }
      if (i.qty != null) e.units.set(i.unit, (e.units.get(i.unit) || 0) + i.qty * f); else e.noQty = true;
      if (!i.optional) e.allOpt = false; e.from.push({ n: r.n, t: r.title, raw: fmtIng(i, f) }); });
  });
  return [...m.values()];
}
function itemQty(e) {
  const parts = [...e.units.entries()].map(([u, q]) => fmtQtyUnit(q, u));
  return parts.length ? parts.join(' + ') : (e.noQty ? 'după gust' : '');
}
function listText(items, withChecks) {
  const by = {}; items.forEach(e => (by[e.aisle] = by[e.aisle] || []).push(e));
  return Object.keys(AISLES).filter(a => by[a]).map(a => AISLES[a].toUpperCase() + '\n' + by[a].map(e => (withChecks ? (S.checked[e.canon] ? '☑ ' : '☐ ') : '• ') + cap(e.canon) + (itemQty(e) ? ' — ' + itemQty(e) : '')).join('\n')).join('\n\n') + (S.extra.length ? '\n\nALTELE\n' + S.extra.map(x => '☐ ' + x.t).join('\n') : '');
}
function pageCart() {
  const el = h('div', { class: 'page' }), rerender = () => { const y = scrollY; mount(pageCart()); scrollTo(0, y); updateBadges(); };
  const ids = Object.keys(S.cart).map(Number).filter(n => BY_ID.has(n));
  let items = buildList();
  if (S.hideHave) items = items.filter(e => !S.pantry[e.canon] && !(S.staples && isStaple(e)));
  const hidden = buildList().length - items.length;
  // rețete în listă
  el.append(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Rețete în listă (' + ids.length + ')'), h('p', {}, 'Ajustează porțiile: cantitățile se recalculează')), h('span', { class: 'sp' }),
    h('button', { class: 'btn sm', onclick: () => pickRecipe('Adaugă în lista de cumpărături', '', n => { if (!S.cart[n]) S.cart[n] = BY_ID.get(n).servings || 1; save(); rerender(); }) }, ic('plus', 14), 'Adaugă rețetă')),
    ids.length ? h('div', { class: 'cart-recs' }, ids.map(n => { const r = BY_ID.get(n); return h('div', { class: 'cr' }, thumb(r, 'sm'), h('a', { href: '#/reteta/' + n }, pad(n) + ' · ' + r.title),
      h('div', { class: 'stepper sm' }, h('button', { class: 'ib sm', 'aria-label': '−', onclick: () => { S.cart[n] = Math.max(1, S.cart[n] - 1); save(); rerender(); } }, ic('minus', 13)), h('b', {}, S.cart[n]), h('button', { class: 'ib sm', 'aria-label': '+', onclick: () => { S.cart[n] = Math.min(24, S.cart[n] + 1); save(); rerender(); } }, ic('plus', 13))),
      h('button', { class: 'ib sm', 'aria-label': 'Scoate', onclick: () => { delete S.cart[n]; save(); rerender(); } }, ic('x', 13))); })) : h('div', { class: 'empty' }, h('div', { style: { fontSize: '34px' } }, '🛒'), h('p', {}, 'Lista e goală. Apasă coșul de pe o rețetă sau planifică săptămâna.'), h('a', { class: 'btn', href: '#/retete' }, 'Răsfoiește rețetele'))));
  if (!ids.length && !S.extra.length) return { title: 'Lista de cumpărături', sub: 'Cantitățile se adună automat din rețetele alese', el };
  // bara de unelte
  const tot = items.reduce((a, e) => a + (+S.prices[e.canon] || 0), 0);
  el.append(h('div', { class: 'card tools-r mt' }, h('div', { class: 'row' },
    h('label', { class: 'tgl-l' }, h('input', { class: 'ck', type: 'checkbox', checked: S.hideHave, onchange: e => { S.hideHave = e.target.checked; save(); rerender(); } }), 'Ascunde ce am deja în casă' + (hidden ? ' (' + hidden + ')' : '')),
    h('label', { class: 'tgl-l' }, h('input', { class: 'ck', type: 'checkbox', checked: S.staples, onchange: e => { S.staples = e.target.checked; save(); rerender(); } }), 'Condimentele sunt în casă'),
    h('label', { class: 'tgl-l' }, h('input', { class: 'ck', type: 'checkbox', checked: S.showPrices, onchange: e => { S.showPrices = e.target.checked; save(); rerender(); } }), 'Prețuri (lei)'), h('span', { class: 'sp' }),
    h('button', { class: 'btn sm', onclick: async () => toast((await copyText(listText(items, true))) ? 'Lista a fost copiată' : 'Nu am putut copia') }, ic('copy', 14), 'Copiază'),
    h('button', { class: 'btn sm', onclick: () => shareText('Lista de cumpărături', listText(items, true)) }, ic('share', 14), 'Trimite'),
    h('button', { class: 'btn sm', onclick: () => window.print() }, ic('print', 14), 'Tipărește'),
    h('button', { class: 'btn sm danger', onclick: () => { S.checked = {}; save(); rerender(); } }, 'Debifează tot'),
    h('button', { class: 'btn sm danger', onclick: async () => { if (await ask('Golești lista de cumpărături (rețetele și articolele extra)?', 'Golește')) { S.cart = {}; S.extra = []; S.checked = {}; save(); rerender(); } } }, ic('trash', 14), 'Golește'))));
  const by = {}; items.forEach(e => (by[e.aisle] = by[e.aisle] || []).push(e));
  const done = items.filter(e => S.checked[e.canon]).length;
  el.append(h('div', { class: 'row prog-r mt' }, h('div', { class: 'pbar g grow' }, h('i', { style: { width: (items.length ? done / items.length * 100 : 0) + '%' } })), h('b', {}, done + '/' + items.length + ' bifate'), S.showPrices ? h('b', { class: 'tot-p' }, 'Total estimat: ' + tot.toFixed(2).replace('.', ',') + ' lei') : null));
  const g = h('div', { class: 'aisles' });
  Object.keys(AISLES).filter(a => by[a]).forEach(a => g.append(h('div', { class: 'card aisle' }, h('div', { class: 'card-h' }, h('h3', {}, AISLES[a]), h('span', { class: 'sp' }), h('span', { class: 'badge' }, by[a].length)),
    h('ul', { class: 'shop' }, by[a].sort((x, y) => x.canon.localeCompare(y.canon, 'ro')).map(e => h('li', { class: (S.checked[e.canon] ? 'done' : '') + (e.allOpt ? ' opt' : '') },
      h('label', {}, h('input', { class: 'ck', type: 'checkbox', checked: !!S.checked[e.canon], onchange: ev => { if (ev.target.checked) S.checked[e.canon] = 1; else delete S.checked[e.canon]; save(); ev.target.closest('li').classList.toggle('done', ev.target.checked); const d = $$('.shop .ck').filter(c => c.checked).length; } }), h('span', { class: 'si-n' }, cap(e.canon)), h('span', { class: 'si-q' }, itemQty(e))),
      S.showPrices ? h('input', { class: 'in price', type: 'number', min: 0, step: '0.1', placeholder: 'lei', value: S.prices[e.canon] || '', 'aria-label': 'Preț ' + e.canon, onchange: ev => { if (ev.target.value) S.prices[e.canon] = +ev.target.value; else delete S.prices[e.canon]; save(); rerender(); } }) : null,
      h('details', { class: 'si-d' }, h('summary', {}, 'din ' + e.from.length), h('div', {}, e.from.map(f => h('div', {}, h('a', { href: '#/reteta/' + f.n }, pad(f.n)), ' ' + f.raw))))))))));
  // extra
  const inp = h('input', { class: 'in', placeholder: 'Adaugă alt articol (ex: pâine, lapte)…', 'aria-label': 'Articol extra', onkeydown: e => { if (e.key === 'Enter') add(); } });
  const add = () => { const t = inp.value.trim(); if (!t) return; S.extra.push({ t, d: 0 }); save(); rerender(); };
  g.append(h('div', { class: 'card aisle' }, h('div', { class: 'card-h' }, h('h3', {}, 'Alte articole')), h('ul', { class: 'shop' }, S.extra.map((x, i) => h('li', { class: x.d ? 'done' : '' }, h('label', {}, h('input', { class: 'ck', type: 'checkbox', checked: !!x.d, onchange: ev => { x.d = ev.target.checked ? 1 : 0; save(); ev.target.closest('li').classList.toggle('done', !!x.d); } }), h('span', { class: 'si-n' }, x.t)), h('button', { class: 'ib sm', 'aria-label': 'Șterge', onclick: () => { S.extra.splice(i, 1); save(); rerender(); } }, ic('x', 13))))), h('div', { class: 'row', style: { marginTop: '10px' } }, inp, h('button', { class: 'btn', onclick: add }, ic('plus', 14), 'Adaugă'))));
  el.append(g);
  return { title: 'Lista de cumpărături', sub: ids.length + ' rețete · ' + items.length + ' articole', el };
}

/* ---------- Ce am în frigider ---------- */
let pantryQ = '';
function pagePantry() {
  const el = h('div', { class: 'page' }), res = h('div', {}), chips = h('div', {});
  const all = new Map(); DATA.forEach(r => r.ings.forEach(i => { if (i.aisle !== 'apa' && !all.has(i.canon)) all.set(i.canon, i.aisle); }));
  const have = () => Object.keys(S.pantry).filter(k => S.pantry[k]);
  const score = r => {
    const req = r.ings.filter(i => !i.optional && i.aisle !== 'apa' && !(S.staples && isStaple(i)));
    const miss = [...new Set(req.filter(i => !S.pantry[i.canon]).map(i => i.canon))], need = new Set(req.map(i => i.canon));
    return { r, miss, pct: need.size ? 1 - miss.length / need.size : 1 };
  };
  const drawRes = () => {
    res.replaceChildren(); const n = have().length;
    if (!n) { res.append(h('div', { class: 'card empty' }, h('div', { style: { fontSize: '34px' } }, '🧊'), h('p', {}, 'Bifează mai sus ce ai în frigider și în cămară. Îți arăt ce poți găti acum și ce îți lipsește.'))); return; }
    const sc = pool().map(score).sort((a, b) => b.pct - a.pct || a.miss.length - b.miss.length || a.r.n - b.r.n);
    const sect = (title, list, sub) => list.length ? h('div', { class: 'card mt' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, title + ' (' + list.length + ')'), h('p', {}, sub))),
      h('div', { class: 'pm-list' }, list.map(x => h('div', { class: 'pm' }, thumb(x.r, 'sm'), h('div', { class: 'pm-b' }, h('a', { href: '#/reteta/' + x.r.n }, pad(x.r.n) + ' · ' + x.r.title),
        h('div', { class: 'pbar g' }, h('i', { style: { width: Math.round(x.pct * 100) + '%' } })), x.miss.length ? h('small', { class: 'muted' }, 'Îți lipsesc: ' + x.miss.join(', ')) : h('small', { style: { color: 'var(--good)' } }, 'Ai tot ce trebuie')),
        x.miss.length ? h('button', { class: 'btn sm', title: 'Adaugă rețeta în listă', onclick: () => { S.cart[x.r.n] = x.r.servings || 1; save(); updateBadges(); toast('Adăugată în listă: ' + x.r.title); } }, ic('cart', 14)) : h('a', { class: 'btn sm pri', href: '#/reteta/' + x.r.n }, ic('play', 13), 'Gătește')))) ) : null;
    res.append(sect('Poți găti acum', sc.filter(x => !x.miss.length), 'Ai toate ingredientele principale'), sect('Aproape: îți lipsește 1–2', sc.filter(x => x.miss.length > 0 && x.miss.length <= 2), 'O mică plimbare până la magazin'), sect('Cu cele mai multe ingrediente potrivite', sc.filter(x => x.miss.length > 2 && x.pct >= 0.4).slice(0, 8), 'Potrivire de cel puțin 40%'));
  };
  const drawChips = () => {
    chips.replaceChildren(); const q = fold(pantryQ);
    Object.keys(AISLES).filter(a => a !== 'apa' && a !== 'altele').forEach(a => {
      const list = [...all.entries()].filter(([c, ai]) => ai === a && (!q || fold(c).includes(q))).map(x => x[0]).sort((x, y) => x.localeCompare(y, 'ro')); if (!list.length) return;
      chips.append(h('div', { class: 'chip-grp pan' }, h('span', { class: 'cg-l' }, AISLES[a]), list.map(c => h('button', { class: 'chip' + (S.pantry[c] ? ' on' : ''), onclick: e => { if (S.pantry[c]) delete S.pantry[c]; else S.pantry[c] = 1; save(); e.currentTarget.classList.toggle('on', !!S.pantry[c]); drawRes(); hdr(); } }, cap(c)))));
    });
  };
  const cnt = h('b', {}), hdr = () => { cnt.textContent = have().length + ' ingrediente selectate'; };
  const exCard = h('div', { class: 'card mt' });
  const drawEx = () => {
    exCard.replaceChildren(h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ingrediente excluse'), h('p', {}, 'Alergii sau ce nu-ți place: rețetele cu ele dispar din liste, sugestii și planul automat'))),
      h('div', { class: 'chip-grp' }, S.excl.map(c => h('button', { class: 'chip on', onclick: () => { S.excl = S.excl.filter(x => x !== c); save(); drawEx(); drawRes(); } }, cap(c), ic('x', 12))), h('select', { class: 'sel inl', 'aria-label': 'Exclude ingredient', onchange: e => { if (e.target.value) { S.excl.push(e.target.value); save(); drawEx(); drawRes(); } } }, h('option', { value: '' }, '+ Exclude un ingredient…'), [...all.keys()].filter(c => !S.excl.includes(c) && !isStaple({ canon: c, aisle: all.get(c) })).sort((x, y) => x.localeCompare(y, 'ro')).map(c => h('option', { value: c }, cap(c))))));
  };
  el.append(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ce ai acasă?'), h('p', {}, 'Bifează ingredientele pe care le ai')), h('span', { class: 'sp' }), cnt,
    h('button', { class: 'btn sm danger', onclick: () => { S.pantry = {}; save(); drawChips(); drawRes(); hdr(); } }, 'Golește')),
    h('div', { class: 'row' }, h('div', { class: 'srch grow' }, ic('search', 16), h('input', { class: 'in', type: 'search', placeholder: 'Filtrează ingredientele…', value: pantryQ, oninput: e => { pantryQ = e.target.value; drawChips(); } })), h('label', { class: 'tgl-l' }, h('input', { class: 'ck', type: 'checkbox', checked: S.staples, onchange: e => { S.staples = e.target.checked; save(); drawRes(); } }), 'Condimentele sunt în casă')), chips));
  drawChips(); hdr(); drawRes(); drawEx(); el.append(res, exCard);
  return { title: 'Ce am în frigider', sub: 'Găsește rețete după ingredientele pe care le ai', el };
}

/* ---------- Jurnal ---------- */
function pageJournal() {
  const el = h('div', { class: 'page' }), rerender = () => { const y = scrollY; mount(pageJournal()); scrollTo(0, y); };
  const log = S.log.filter(l => BY_ID.has(l.id)).sort((a, b) => b.date.localeCompare(a.date)), today = new Date();
  const monthKey = todayStr().slice(0, 7), thisMonth = log.filter(l => l.date.startsWith(monthKey)).length;
  const days = new Set(log.map(l => l.date)); let streak = 0; { let d = new Date(); if (!days.has(ymd(d))) d = addDays(d, -1); while (days.has(ymd(d))) { streak++; d = addDays(d, -1); } }
  const cnt = {}; log.forEach(l => cnt[l.id] = (cnt[l.id] || 0) + 1); const topId = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  el.append(h('div', { class: 'kpis' }, kpi('Gătite în total', log.length + DATA.filter(r => r.cooked && !S.log.some(l => l.id === r.n)).length, 'incluzând „Deja gătite” din Notion'), kpi('Luna aceasta', thisMonth, RO_MONTHS[today.getMonth()]), kpi('Serie de zile', streak, streak ? 'zile la rând' : 'începe azi'), kpi('Rețete diferite', DATA.filter(isCooked).length, 'din ' + DATA.length), kpi('Preferata', topId ? pad(+topId[0]) : '—', topId ? tr(BY_ID.get(+topId[0]).title).slice(0, 26) + ' · ×' + topId[1] : 'încă nimic')));
  // hartă de căldură 20 de săptămâni
  const start = addDays(mondayOf(today), -19 * 7), cells = [], byDay = {}; log.forEach(l => byDay[l.date] = (byDay[l.date] || 0) + 1);
  for (let w = 0; w < 20; w++) for (let d = 0; d < 7; d++) { const dt = addDays(start, w * 7 + d), k = ymd(dt), n = byDay[k] || 0; cells.push(h('i', { class: 'hc l' + Math.min(n, 4) + (dt > today ? ' fut' : ''), title: fmtDay(dt) + ': ' + n + ' gătite', style: { gridColumn: w + 1, gridRow: d + 1 } })); }
  el.append(h('div', { class: 'card mt' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ultimele 20 de săptămâni'), h('p', {}, 'Fiecare pătrat este o zi'))), h('div', { class: 'heat' }, cells)));
  // adăugare manuală
  const sel = h('select', { class: 'sel' }, DATA.map(r => h('option', { value: r.n }, pad(r.n) + ' · ' + r.title))), dt = h('input', { class: 'in', type: 'date', value: todayStr(), max: todayStr() }), nt = h('input', { class: 'in', placeholder: 'Notă (opțional)' });
  el.append(h('div', { class: 'card mt' }, h('div', { class: 'card-h' }, h('h3', {}, 'Adaugă în jurnal')), h('div', { class: 'row' }, sel, dt, nt, h('button', { class: 'btn pri', onclick: () => { logCook(BY_ID.get(+sel.value), dt.value || todayStr(), nt.value.trim()); toast('Adăugat în jurnal'); rerender(); } }, ic('plus', 14), 'Adaugă'))));
  const lst = h('div', { class: 'card mt' }, h('div', { class: 'card-h' }, h('h3', {}, 'Istoric')));
  const seeded = DATA.filter(r => r.cooked && !S.log.some(l => l.id === r.n));
  if (!log.length && !seeded.length) lst.append(h('div', { class: 'empty' }, 'Nimic încă. Apasă „Am gătit-o azi” pe o rețetă.'));
  let curM = ''; const ul = h('div', { class: 'jr' });
  log.forEach(l => { const r = BY_ID.get(l.id); if (!r) return; const m = l.date.slice(0, 7); if (m !== curM) { curM = m; ul.append(h('div', { class: 'jr-m' }, cap(RO_MONTHS[+m.slice(5) - 1]) + ' ' + m.slice(0, 4))); }
    ul.append(h('div', { class: 'jr-i' }, thumb(r, 'sm'), h('div', { class: 'grow' }, h('a', { href: '#/reteta/' + r.n }, pad(r.n) + ' · ' + r.title), h('small', { class: 'muted' }, fmtLong(l.date) + (l.note ? ' · ' + l.note : ''))), h('button', { class: 'ib sm', 'aria-label': 'Șterge', onclick: () => { S.log.splice(S.log.indexOf(l), 1); save(); rerender(); } }, ic('trash', 13)))); });
  seeded.forEach(r => ul.append(h('div', { class: 'jr-i' }, thumb(r, 'sm'), h('div', { class: 'grow' }, h('a', { href: '#/reteta/' + r.n }, pad(r.n) + ' · ' + r.title), h('small', { class: 'muted' }, 'din Notion: „Deja gătite” (fără dată)')))));
  lst.append(ul); el.append(lst);
  return { title: 'Jurnal de gătit', sub: 'Ce ai gătit și când', el };
}

/* ---------- Statistici ---------- */
function pageStats() {
  const el = h('div', { class: 'page' }), g = h('div', { class: 'grid' });
  const cnt = (arr, fn) => { const m = {}; arr.forEach(x => fn(x).forEach(k => m[k] = (m[k] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const top = cnt(DATA, r => [...new Set(r.ings.filter(i => !isStaple(i)).map(i => i.canon))]).slice(0, 14).map(([l, v]) => ({ l: cap(l), v }));
  const diet = cnt(DATA, r => [DIETS[r.diet]]).map(([l, v]) => ({ l, v }));
  const aisles = cnt(DATA, r => [...new Set(r.ings.map(i => i.aisle))].filter(a => a !== 'apa')).map(([a, v]) => ({ l: AISLES[a] || a, v }));
  const nIng = [3, 4, 5, 6, 7, 8].map(n => ({ l: n + (n === 8 ? '+' : '') + ' ingrediente', v: DATA.filter(r => n === 8 ? r.ings.length >= 8 : r.ings.length === n).length }));
  const nc = DATA.filter(r => r.nocook).length;
  const ratings = [5, 4, 3, 2, 1].map(s => ({ l: s + ' ★', v: DATA.filter(r => S.rating[r.n] === s).length }));
  const months = {}; S.log.filter(l => BY_ID.has(l.id)).forEach(l => { const m = l.date.slice(0, 7); months[m] = (months[m] || 0) + 1; });
  const mk = Object.keys(months).sort().slice(-8).map(m => ({ l: cap(RO_MONTHS[+m.slice(5) - 1]) + ' ' + m.slice(2, 4), v: months[m] }));
  const times = DATA.filter(r => r.minutes); const totalMin = times.reduce((a, r) => a + r.minutes, 0);
  const vegN = DATA.filter(r => r.diet === 'vegan' || r.diet === 'vegetarian').length, shortN = DATA.filter(r => r.ings.length <= 5).length, t3 = top.slice(0, 3).map(x => x.l.toLowerCase()).join(', '), topAisle = aisles[0] ? aisles[0].l : '';
  const cuis = cnt(DATA.filter(r => r.cuisine), r => [r.cuisine]).map(([l, v]) => ({ l, v })), lv = LEVELS.map(l => ({ l, v: DATA.filter(r => r.level === l).length }));
  const cuiCard = h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Bucătării din lume'), h('p', {}, 'Rețete cu bucătărie atribuită'))), cuis.length ? bars(cuis.slice(0, 12)) : h('div', { class: 'empty' }, 'Nicio rețetă cu bucătărie.'),
    impact(cuis.length ? cuis.length + ' bucătării diferite în meniu: poți alterna gusturile pe parcursul săptămânii fără să repeți aceeași familie de arome; cea mai bogată este ' + cuis[0].l + ' (' + cuis[0].v + ' rețete).' : 'adaugă rețete cu bucătărie atribuită ca să vezi echilibrul meniului.'));
  const lvlCard = h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Nivel de dificultate'), h('p', {}, 'Ușor ≤ 20 min și puține ingrediente; Avansat peste 45 min'))), donut(lv, DATA.length, 'rețete'),
    impact(lv[0].v + ' rețete sunt ușoare, bune pentru zilele de lucru; cele ' + lv[2].v + ' avansate cer timp și tehnică, deci le planifici pentru weekend sau pentru ocazii.'));
  g.append(h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Dietă'), h('p', {}, 'Calculat din ingrediente'))), donut(diet, DATA.length, 'rețete'), impact(Math.round(vegN / DATA.length * 100) + '% din rețete nu au carne sau pește. Poți construi o săptămână fără carne fără să repeți mâncarea, iar cele cu pește sunt ' + DATA.filter(r => r.diet === 'pește').length + ' de ținut în plan pentru varietate.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Fără foc vs. cu gătit'), h('p', {}, 'Estimat după pașii de preparare'))), donut([{ l: 'Fără foc / la rece', v: nc }, { l: 'Cu gătit', v: DATA.length - nc }], nc, 'fără foc'), impact(nc + ' rețete se pot face fără aragaz sau cuptor. Sunt cele mai sigure pentru pachetul de la serviciu și pentru zilele fără timp.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ingredientele cele mai folosite'), h('p', {}, 'În câte rețete apar (fără condimente)'))), bars(top), impact('dacă ții în casă ' + t3 + ', poți găti aproape oricând fără drum la magazin, pentru că apar în cele mai multe rețete.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ce cumperi cel mai des'), h('p', {}, 'Rețete care ating fiecare raion'))), bars(aisles), impact(tf('raionul „{0}” apare în cele mai multe rețete, deci acolo se duce cea mai mare parte din coș. Parcurge lista pe raioane ca să termini mai repede cumpărăturile.', topAisle))),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Complexitate'), h('p', {}, 'Număr de ingrediente pe rețetă'))), bars(nIng), impact(shortN + ' rețete au cel mult 5 ingrediente: listă scurtă, cost mic și pregătire rapidă. Pentru săptămânile aglomerate, alege-le pe acestea.')),
    cuiCard, lvlCard,
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Metode de gătit'), h('p', {}, 'O rețetă poate folosi mai multe'))), bars(METHODS_ALL.map(m => ({ l: cap(m), v: DATA.filter(r => r.methods.includes(m)).length }))),
      impact(DATA.filter(r => r.methods.includes('cuptor')).length + ' rețete merg la cuptor (le pui și pleci din bucătărie), iar ' + DATA.filter(r => r.methods.includes('fără foc')).length + ' nu cer deloc foc. Filtrează după metodă când ai doar un aragaz liber sau vrei să nu stai lângă tigaie.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Restricții & gust'), h('p', {}, 'Calculat din ingrediente (orientativ)'))), bars(FLAGS_ALL.map(m => ({ l: cap(m), v: DATA.filter(r => r.flags.includes(m)).length }))),
      impact('dacă gătești pentru cineva cu intoleranțe, ai ' + DATA.filter(r => r.flags.includes('fără gluten')).length + ' rețete fără gluten și ' + DATA.filter(r => r.flags.includes('fără lactoză')).length + ' fără lactoză; ' + DATA.filter(r => r.flags.includes('picant')).length + ' sunt picante, deci le ții separat de mesele cu copii. Verifică mereu etichetele produselor.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ce ai gătit pe lună'), h('p', {}, 'Din jurnal'))), (mk.length ? bars(mk) : h('div', { class: 'empty' }, 'Încă nu ai intrări în jurnal.')), impact(mk.length ? 'arată cât de constant gătești. Dacă o lună scade, planifică din nou săptămâna ca să revii la ritm.' : 'fără intrări nu se vede ritmul tău. Apasă „Am gătit-o” pe rețete și aici apare evoluția lunară.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Notele tale'), h('p', {}, 'Rețete cotate cu stele'))), bars(ratings), impact(DATA.some(r => S.rating[r.n]) ? 'rețetele de 4–5 stele sunt cele de repetat în plan; cele de 1–2 stele pot fi excluse din sugestii.' : 'încă nu ai note, deci nu se poate spune care rețete merită repetate. Notează după fiecare masă gătită și vei vedea favoritele tale reale.')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'În cifre'))), h('ul', { class: 'facts' },
      h('li', {}, h('b', {}, times.length ? Math.round(totalMin / times.length) + ' min' : '—'), ' timp mediu de pregătire'), h('li', {}, h('b', {}, Math.min(...times.map(r => r.minutes)) + ' – ' + Math.max(...times.map(r => r.minutes)) + ' min'), ' interval de timp'),
      h('li', {}, h('b', {}, new Set(DATA.flatMap(r => r.ings.map(i => i.canon))).size), ' ingrediente diferite în toate rețetele'), h('li', {}, h('b', {}, DATA.filter(r => r.minutes && r.minutes <= 10).length), ' rețete se fac în 10 minute sau mai puțin'), h('li', {}, h('b', {}, DATA.filter(r => r.diet === 'vegan').length + DATA.filter(r => r.diet === 'vegetarian').length), ' rețete fără carne și fără pește'))));
  el.append(g);
  return { title: 'Statistici', sub: 'Numere calculate din rețetele tale, fără date inventate', el };
}

/* ---------- Setări ---------- */
const THEMES = [{ id: 'dashivo', name: 'Dashivo Red', desc: 'Meniu roșu · carduri albe', sw: ['#f6f4f2', '#c8000a', '#ffffff'] }, { id: 'midnight', name: 'Midnight Orange', desc: 'Albastru închis · portocaliu', sw: ['#0f0e0f', '#111a22', '#15202a'] }, { id: 'cream', name: 'Cream Pastel', desc: 'Crem cald · meniu negru', sw: ['#fbf3e6', '#1d1b19', '#f2eadc'] }];
function applyTheme(id) {
  const t = THEMES.find(x => x.id === id) || THEMES[0]; S.theme = t.id; document.documentElement.dataset.theme = t.id; save();
  const pal = { dashivo: ['#c8000a', '#1f1517', '#e5484f', '#8c8082', '#2b8a4b', '#2f6fb8', '#b7791f', '#7b52b8', '#d9703f', '#3a9a9a', '#a0306e', '#6b7280'], midnight: ['#fc9751', '#d9703f', '#b3a597', '#5b6470', '#3ecf8e', '#58a6ff', '#b07cff', '#f5c451', '#ff7a7a', '#5fd0d0', '#e089c0', '#8d95a3'], cream: ['#e48fc0', '#8fa352', '#e9c545', '#7f9fdc', '#c9a98a', '#6b7280', '#9b6fd0', '#3ecf8e', '#d9703f', '#3a9a9a', '#a0306e', '#8c8082'] }[t.id];
  CHART.splice(0, CHART.length, ...pal);
  const mc = $('meta[name=theme-color]'); if (mc) mc.content = { dashivo: '#c8000a', midnight: '#0f0e0f', cream: '#1d1b19' }[t.id];
}
function applyScale() { document.documentElement.style.zoom = S.scale === 1 ? '' : S.scale; }
function pageSettings() {
  const el = h('div', { class: 'page' }), rerender = () => { const y = scrollY; mount(pageSettings()); scrollTo(0, y); }, g = h('div', { class: 'grid' });
  g.append(h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Design'), h('p', {}, 'Aceleași trei teme ca în celelalte proiecte Dashivo'))),
    h('div', { class: 'themes' }, THEMES.map(t => h('button', { class: 'th-card' + (S.theme === t.id ? ' on' : ''), onclick: () => { applyTheme(t.id); rerender(); } }, h('span', { class: 'th-prev' }, h('i', { style: { background: t.sw[1] } }), h('i', { style: { background: t.sw[0] } }, h('b', { style: { background: t.sw[2] } }), h('b', { style: { background: t.sw[2] } }))), h('b', {}, t.name), h('small', {}, t.desc))))),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Mărimea textului'), h('p', {}, 'Util pe telefon, în bucătărie'))), h('div', { class: 'seg' }, [[0.92, 'Mic'], [1, 'Normal'], [1.12, 'Mare'], [1.25, 'Foarte mare']].map(([v, l]) => h('button', { class: S.scale === v ? 'on' : '', onclick: () => { S.scale = v; save(); applyScale(); rerender(); } }, l)))),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Sursa datelor'), h('p', {}, 'Rețetele vin din pagina Notion „Retete de mancare”'))), h('p', { class: 'muted' }, META.notion_count + ' rețete din Notion (sincronizate la ' + META.synced + ', cu fotografii luate de pe alte site-uri) + ' + META.sug_count + ' rețete compuse de Claude după preparatele clasice, cu fotografii reale de pe Wikimedia Commons. ' + META.hidden + ' rețete fără fotografie reală sunt ascunse. Pagina nu se actualizează singură: pentru rețete noi, cere o reîmprospătare.'), h('a', { class: 'btn sm', href: META.notion, target: '_blank', rel: 'noopener' }, ic('ext', 14), 'Deschide în Notion')),
    Object.keys(S.hideR || {}).length ? h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Rețete ascunse de tine'), h('p', {}, 'Ascunse pentru că fotografia nu arăta preparatul'))), h('p', { class: 'muted' }, Object.keys(S.hideR).map(n => BY_ID.get(+n)).filter(Boolean).map(r => r.title).join(', ')), h('button', { class: 'btn', onclick: () => { S.hideR = {}; save(); toast('Rețetele sunt din nou vizibile'); rerender(); } }, 'Arată-le din nou')) : null,
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Copie de siguranță'), h('p', {}, 'Favorite, note, jurnal, plan și listă sunt salvate doar în acest browser'))),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), a = h('a', { href: URL.createObjectURL(b), download: 'dashivo-retete-' + todayStr() + '.json' }); document.body.append(a); a.click(); a.remove(); } }, ic('down', 14), 'Exportă'),
        h('label', { class: 'btn' }, ic('up', 14), 'Importă', h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (typeof d !== 'object' || !d || d.v !== 1) throw 0; if (await ask('Înlocuiești datele curente cu cele din fișier?', 'Importă')) { S = Object.assign(DEF(), d); save(); applyTheme(S.theme); applyScale(); updateBadges(); rerender(); toast('Date importate'); } } catch (x) { toast('Fișier invalid'); } } })))),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Resetare'), h('p', {}, 'Șterge datele locale (nu atinge Notion)'))), h('button', { class: 'btn danger', onclick: async () => { if (await ask('Ștergi toate datele locale: favorite, note, jurnal, plan, listă?', 'Șterge tot')) { S = DEF(); save(); applyTheme(S.theme); applyScale(); updateBadges(); rerender(); } } }, ic('trash', 14), 'Șterge datele locale')),
    h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('h3', {}, 'Scurtături')), h('ul', { class: 'facts keys' }, [['/ sau Ctrl+K', 'căutare rapidă'], ['R', 'rețetă aleatorie'], ['H', 'acasă'], ['L', 'lista de cumpărături'], ['← →', 'pași în modul gătit'], ['Esc', 'închide'], ['G', 'pe pagina unei rețete: pornește modul gătit']].map(([k, d]) => h('li', {}, h('kbd', {}, k), ' ' + d)))));
  el.append(g);
  return { title: 'Setări', sub: 'Teme, text, copie de siguranță', el };
}
