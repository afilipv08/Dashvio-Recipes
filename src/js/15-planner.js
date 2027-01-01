'use strict';
/* ================= Meal planner — funcționalitatea principală =================
   S.plan[luni][zi 0-6][masă] = [ { u, id, sv, done, lock, left, src, x2 } | { u, txt } ]
   left = resturi dintr-o masă gătită (src = u-ul ei): nu se gătesc și nu se cumpără încă o dată. */
let planDay = todayStr();
const MP_DEF = () => ({ days: [0, 1, 2, 3, 4, 5, 6], slots: { b: true, l: true, s: false, d: true }, diet: 'all', flags: [], wd: 45, we: 90, left: false, fav: true, pantry: true, people: 2 });
const mp = () => Object.assign(MP_DEF(), S.mp || {});
const MP_DIETS = [['all', 'Orice'], ['pesc', 'Fără carne, cu pește'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegetal']];
const MP_FLAGS = ['fără gluten', 'fără lactoză', 'fără ouă', 'fără nuci', 'fără zahăr adăugat'];
const MP_TIMES = [15, 20, 30, 45, 60, 90, 999];
const MP_PRESETS = [
  ['⚖️', 'Echilibrat', { diet: 'all', wd: 45, we: 90, left: false }], ['⚡', 'Rapid', { diet: 'all', wd: 20, we: 30, left: false }],
  ['🍲', 'Gătesc o dată, mănânc de două ori', { diet: 'all', wd: 60, we: 90, left: true }], ['🥦', 'Vegetarian', { diet: 'vegetarian', wd: 45, we: 90, left: false }], ['🐟', 'Pește și legume', { diet: 'pesc', wd: 45, we: 90, left: false }]
];
const SLOT_BY = Object.fromEntries(SLOTS.map(s => [s[0], s]));
const SLOT_TIME = { b: [8, 0], l: [13, 0], s: [16, 30], d: [19, 30] };
const uid = () => Math.random().toString(36).slice(2, 9);
const weekKey = off => ymd(addDays(mondayOf(new Date()), off * 7));
const wkOf = day => ymd(mondayOf(parseYmd(day)));
const diOf = day => (parseYmd(day).getDay() + 6) % 7;
const dayOf = (wk, di) => ymd(addDays(parseYmd(wk), di));
const isPast = (wk, di) => dayOf(wk, di) < todayStr();

/* planurile vechi țineau un singur id pe masă */
function normalizePlan() {
  const sv = mp().people;
  if (!S.plan || typeof S.plan !== 'object') S.plan = {};
  Object.values(S.plan).forEach(w => Object.values(w || {}).forEach(d => Object.keys(d || {}).forEach(k => {
    if (!Array.isArray(d[k])) { if (d[k]) d[k] = [{ u: uid(), id: +d[k], sv }]; else delete d[k]; }
  })));
}
normalizePlan();

const ents = (wk, di, k) => ((S.plan[wk] || {})[di] || {})[k] || [];
function slotArr(wk, di, k) { const w = S.plan[wk] = S.plan[wk] || {}, d = w[di] = w[di] || {}; return d[k] = d[k] || []; }
function planMeals(wk) {
  const out = [];
  for (let di = 0; di < 7; di++) for (const [k] of SLOTS) ents(wk, di, k).forEach(e => { const r = e.id ? BY_ID.get(e.id) : null; if (r || e.txt) out.push({ di, k, e, r }); });
  return out;
}
const planRecipes = wk => planMeals(wk).filter(x => x.r).map(x => x.r.n);
const cookMin = x => x.r && !x.e.left ? x.r.minutes || 0 : 0;
const findBy = (wk, fn) => planMeals(wk).find(x => fn(x.e));
function addEntry(wk, di, k, o) { const e = Object.assign({ u: uid() }, o.id ? { sv: mp().people } : {}, o); slotArr(wk, di, k).push(e); save(); return e; }
function dropEntry(wk, e) {
  const x = findBy(wk, y => y === e); if (!x) return;
  const a = slotArr(wk, x.di, x.k); a.splice(a.indexOf(e), 1);
  if (e.left) { const s = findBy(wk, y => y.u === e.src); if (s && s.e.x2) { s.e.sv = Math.max(1, s.e.sv - e.sv); delete s.e.x2; } }
  planMeals(wk).filter(y => y.e.src === e.u).forEach(y => { const b = slotArr(wk, y.di, y.k); b.splice(b.indexOf(y.e), 1); });
  save();
}
function setRecipe(wk, e, id) { planMeals(wk).forEach(y => { if (y.e.src === e.u) y.e.id = id; }); if (e.left) { const s = findBy(wk, y => y.u === e.src); if (s && s.e.x2) { s.e.sv = Math.max(1, s.e.sv - e.sv); delete s.e.x2; } delete e.left; delete e.src; } e.id = id; delete e.done; save(); }
function addLeftover(wk, di, e) {
  if (di > 5 || e.left || e.x2) return false;
  const sv = mp().people; e.sv += sv; e.x2 = true; addEntry(wk, di + 1, 'l', { id: e.id, sv, left: true, src: e.u }); return true;
}
function toggleDone(wk, x) {
  const day = dayOf(wk, x.di);
  if (x.e.done) { delete x.e.done; if (!x.e.left) { const i = S.log.map(l => l.id + l.date).lastIndexOf(x.r.n + day); if (i >= 0) S.log.splice(i, 1); } }
  else { x.e.done = true; if (!x.e.left) { logCook(x.r, day); toast('Notat în jurnal'); } }
  save();
}

/* ---------- generatorul ---------- */
function mpFits(r, k, di, p) {
  if (excluded(r)) return false;
  if (k === 'b' ? r.meal !== 'mic dejun' : k === 's' ? r.cat !== 'gustari' && r.cat !== 'desert' : r.meal !== 'prânz / cină' || r.cat === 'gustari') return false;
  if (p.diet === 'vegan' ? r.diet !== 'vegan' : p.diet === 'vegetarian' ? r.diet !== 'vegan' && r.diet !== 'vegetarian' : p.diet === 'pesc' ? r.diet === 'carne' : false) return false;
  if (!p.flags.every(f => r.flags.includes(f))) return false;
  return (r.minutes || 0) <= (di < 5 ? p.wd : p.we);
}
function mpContext(wk) {
  const c = { used: {}, prot: {}, day: {}, canon: new Set(), recent: new Set() }, from = ymd(addDays(new Date(), -14));
  planMeals(ymd(addDays(parseYmd(wk), -7))).forEach(x => x.r && c.recent.add(x.r.n));
  S.log.forEach(l => { if (l.date >= from) c.recent.add(l.id); });
  planMeals(wk).forEach(x => x.r && mpTake(c, x.r, x.di)); return c;
}
function mpTake(c, r, di) {
  c.used[r.n] = (c.used[r.n] || []).concat(di); const p = r.proteins[0]; if (p) c.prot[p] = (c.prot[p] || 0) + 1;
  (c.day[di] = c.day[di] || []).push(r); r.ings.forEach(i => { if (!isStaple(i)) c.canon.add(i.canon); });
}
function mpScore(r, k, di, p, c) {
  let s = Math.random() * 2.5; const rate = S.rating[r.n] || 0;
  if (c.recent.has(r.n)) s -= 3;
  if (p.fav && S.fav[r.n]) s += 2;
  s += rate >= 4 ? 2 : rate && rate <= 2 ? -5 : 0;
  const pr = r.proteins[0];
  if (pr) { s -= 0.6 * (c.prot[pr] || 0); [di - 1, di].forEach(d => (c.day[d] || []).forEach(q => { if (q.proteins[0] === pr) s -= 1.5; })); }
  (c.day[di] || []).forEach(q => { if (q.cat === r.cat) s -= 1.5; });
  const need = r.ings.filter(i => !isStaple(i));
  s += Math.min(1.5, 0.3 * need.filter(i => c.canon.has(i.canon)).length);
  if (p.pantry && need.length) s += 3 * need.filter(i => S.pantry[i.canon]).length / need.length;
  if (k === 'l' && ['supe', 'salate', 'sandvisuri'].includes(r.cat)) s += 0.8;
  if (k === 's' && r.cat === 'desert') s -= di < 5 ? 1.5 : 0;
  return s;
}
function mpRank(k, di, p, c, skip) {
  const all = DATA.filter(r => r.n !== skip && mpFits(r, k, di, p)); let a = all.filter(r => !c.used[r.n]);
  if (!a.length) a = all.filter(r => c.used[r.n].every(d => Math.abs(d - di) > 1)); if (!a.length) a = all;
  return a.map(r => [mpScore(r, k, di, p, c), r]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
}
/* replace = înlocuiește tot ce nu e blocat sau gătit; zilele trecute rămân neatinse */
function generatePlan(wk, replace) {
  const p = mp(), days = p.days.filter(di => !isPast(wk, di)), res = { added: 0, missing: 0 };
  if (replace) { const keep = new Set(); planMeals(wk).forEach(x => { if (x.e.lock || x.e.done) { keep.add(x.e.u); if (x.e.src) keep.add(x.e.src); } });
    planMeals(wk).forEach(x => { if (x.r && days.includes(x.di) && !keep.has(x.e.u)) dropEntry(wk, x.e); }); }
  const c = mpContext(wk);
  days.sort((a, b) => a - b).forEach(di => SLOTS.forEach(([k]) => {
    if (!p.slots[k] || ents(wk, di, k).length) return;
    if (k === 'l' && p.left && di > 0 && !isPast(wk, di - 1)) {
      const s = ents(wk, di - 1, 'd').find(e => e.id && !e.left && !e.done && !e.x2);
      if (s && addLeftover(wk, di - 1, s)) { res.added++; return; }
    }
    const r = mpRank(k, di, p, c)[0]; if (!r) { res.missing++; return; }
    addEntry(wk, di, k, { id: r.n, sv: p.people }); mpTake(c, r, di); res.added++;
  }));
  save(); return res;
}
function withUndo(wk, fn, msg) {
  const old = JSON.stringify(S.plan[wk] || null), out = fn();
  toast(typeof msg === 'function' ? msg(out) : msg, { label: 'Refă planul vechi', fn: () => { const o = JSON.parse(old); if (o) S.plan[wk] = o; else delete S.plan[wk]; save(); render(); } });
  return out;
}
function runGenerator(wk, replace) {
  withUndo(wk, () => generatePlan(wk, replace), o => o.missing ? tf('Mese adăugate: {0} · fără rețetă potrivită: {1}. Relaxează timpul sau filtrele.', o.added, o.missing) : o.added ? tf('Mese adăugate: {0}', o.added) : 'Nu era nimic de completat');
  if (parseRoute().name === '') { planRefresh(); scrollTo(0, 0); } else go('');
}

/* ---------- lista de cumpărături din plan ---------- */
function planNeeds(wk) { const m = {}; planMeals(wk).forEach(x => { if (x.r && !x.e.left && !x.e.done && !isPast(wk, x.di)) m[x.r.n] = (m[x.r.n] || 0) + x.e.sv; }); return m; }
function cartSynced(wk) { const n = planNeeds(wk), o = (S.planCart || {})[wk] || {}, a = Object.keys(n); return a.length > 0 && a.length === Object.keys(o).length && a.every(i => o[i] === n[i] && (S.cart[i] || 0) >= n[i]); }
function syncCart(wk) {
  const q = () => Object.fromEntries(buildList().map(e => [e.canon, [...e.units.values()].reduce((a, b) => a + b, 0)])), before = q();
  const pc = S.planCart = S.planCart || {};
  Object.keys(pc).forEach(w => { if (w !== wk && w >= weekKey(0)) return; Object.entries(pc[w]).forEach(([i, sv]) => { const left = (S.cart[i] || 0) - sv; if (left > 0) S.cart[i] = left; else delete S.cart[i]; }); delete pc[w]; });
  const n = planNeeds(wk); Object.entries(n).forEach(([i, sv]) => { S.cart[i] = (S.cart[i] || 0) + sv; }); pc[wk] = n;
  const after = q(); Object.keys(after).forEach(c => { if (!(c in before) || after[c] > before[c] + 1e-6) delete S.checked[c]; });
  save(); updateBadges();
}
function planShop(wk) {
  const m = {}; Object.keys(planNeeds(wk)).forEach(i => BY_ID.get(+i).ings.forEach(g => { if (g.aisle === 'apa' || isStaple(g)) return; (m[g.canon] = m[g.canon] || new Set()).add(i); }));
  const all = Object.keys(m); return { total: all.length, have: all.filter(c => S.pantry[c]).length, shared: all.filter(c => m[c].size > 1).length };
}

/* ---------- ferestre ---------- */
function dialog(title, sub, cls) {
  const back = h('div', { class: 'back on' }), body = h('div', { class: 'dlg-c' }), close = () => { back.remove(); box.remove(); removeEventListener('hashchange', close); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') close(); };
  const box = h('div', { class: 'modal on dlg mpd ' + (cls || ''), role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'dlg-b' }, h('div', { class: 'mpd-h' }, h('div', {}, h('h3', {}, title), sub ? h('p', { class: 'muted' }, sub) : null), h('button', { class: 'ib', 'aria-label': 'Închide', onclick: close }, ic('x'))), body));
  back.onclick = close; addEventListener('hashchange', close); document.addEventListener('keydown', esc); document.body.append(back, box); return { body, close, box };
}
const segm = (opts, val, on, cls) => h('div', { class: 'seg ' + (cls || '') }, opts.map(([v, l, t]) => h('button', { type: 'button', class: v === val ? 'on' : '', 'aria-pressed': String(v === val), title: t || null, onclick: () => on(v) }, l)));
const chipT = (l, on, fn) => h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: fn }, l);
function stepper(val, set, lab, min = 1, max = 24) {
  const b = h('b', {}, val); const upd = d => { val = Math.max(min, Math.min(max, val + d)); b.textContent = val; set(val); };
  return h('div', { class: 'stepper sm', role: 'group', 'aria-label': lab }, h('button', { type: 'button', class: 'ib sm', 'aria-label': 'Mai puține porții', onclick: () => upd(-1) }, ic('minus', 13)), b, h('button', { type: 'button', class: 'ib sm', 'aria-label': 'Mai multe porții', onclick: () => upd(1) }, ic('plus', 13)));
}
const fld = (l, ...k) => h('div', { class: 'mp-f' }, h('div', { class: 'mp-fl' }, l), h('div', { class: 'mp-fc' }, k));
function prefsForm() {
  const el = h('div', { class: 'mp-form' });
  const draw = () => {
    const p = mp(), set = o => { S.mp = Object.assign(mp(), o); save(); draw(); };
    const tog = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : arr.concat(v);
    const tSeg = key => h('select', { class: 'in', 'aria-label': key === 'wd' ? 'Timp maxim luni–vineri' : 'Timp maxim în weekend', onchange: e => set({ [key]: +e.target.value }) }, MP_TIMES.map(t => h('option', { value: t, selected: p[key] === t }, t === 999 ? 'oricât' : '≤ ' + t + ' min')));
    const cnt = k => new Set([].concat(DATA.filter(r => mpFits(r, k, 0, p)), DATA.filter(r => mpFits(r, k, 5, p)))).size, nm = cnt('l'), nb = cnt('b');
    el.replaceChildren(
      h('div', { class: 'chip-grp' }, MP_PRESETS.map(([em, l, o]) => chipT([em + ' ', h('span', {}, l)], Object.keys(o).every(k => p[k] === o[k]), () => set(o)))),
      fld('Persoane', stepper(p.people, v => { S.mp = Object.assign(mp(), { people: v }); save(); }, 'Persoane', 1, 12)),
      fld('Mese', SLOTS.map(([k, l, em]) => chipT([em + ' ', h('span', {}, l)], p.slots[k], () => set({ slots: Object.assign({}, p.slots, { [k]: !p.slots[k] }) })))),
      fld('Zile', RO_DAYS_S.map((d, i) => chipT(d, p.days.includes(i), () => set({ days: tog(p.days, i) })))),
      fld('Dietă', MP_DIETS.map(([v, l]) => chipT(l, p.diet === v, () => set({ diet: v })))),
      fld('Fără', MP_FLAGS.map(f => chipT(cap(f), p.flags.includes(f), () => set({ flags: tog(p.flags, f) })))),
      fld('Timp pe rețetă', h('label', { class: 'mp-t' }, h('span', {}, 'Luni–vineri'), tSeg('wd')), h('label', { class: 'mp-t' }, h('span', {}, 'Weekend'), tSeg('we'))),
      fld('Reguli', chipT('Cina devine prânzul de a doua zi', p.left, () => set({ left: !p.left })), chipT('Preferă favoritele', p.fav, () => set({ fav: !p.fav })), chipT('Folosește ce am în frigider', p.pantry, () => set({ pantry: !p.pantry }))),
      impact(nm < 14 ? tf('se potrivesc {0} rețete de prânz sau cină și {1} de mic dejun, deci unele se pot repeta sau pot lipsi. Mărește timpul ori scoate un filtru pentru mai multă varietate.', nm, nb) : tf('se potrivesc {0} rețete de prânz sau cină și {1} de mic dejun, destule pentru o săptămână variată.', nm, nb)),
      p.flags.length ? h('p', { class: 'muted mp-note' }, 'Filtrele „Fără” sunt calculate automat din ingrediente. Dacă ai o alergie, verifică rețeta și etichetele produselor.') : null);
  };
  draw(); return el;
}
function openGenerator() {
  let wk = wkOf(planDay); if (isPast(wk, 6)) wk = weekKey(0);
  const d = dialog('Generează meniul', 'Alege o dată ce îți place; setările se păstrează', 'wide'), foot = h('div', { class: 'mp-foot' });
  const draw = () => {
    const has = planRecipes(wk).length, run = rep => { if (!mp().days.length || !Object.values(mp().slots).some(Boolean)) { toast('Alege cel puțin o zi și o masă'); return; } d.close(); planDay = wk === weekKey(0) ? todayStr() : wk; runGenerator(wk, rep); };
    foot.replaceChildren(segm([[weekKey(0), 'Săptămâna aceasta'], [weekKey(1), 'Săptămâna viitoare']], wk, v => { wk = v; draw(); }),
      wk === weekKey(0) ? h('p', { class: 'muted mp-note' }, 'Zilele care au trecut rămân neatinse.') : null,
      h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: () => run(false) }, ic('wand'), has ? 'Completează ce lipsește' : 'Generează meniul'), has ? h('button', { class: 'btn', onclick: () => run(true) }, ic('shuffle'), 'Regenerează tot') : null),
      has ? h('p', { class: 'muted mp-note' }, 'La regenerare rămân mesele blocate și cele gătite.') : null);
  };
  draw(); d.body.append(prefsForm(), foot);
}
/* alege o rețetă; cu masă = întâi cele potrivite preferințelor */
function pickRecipe(title, slot, onPick, onText) {
  const d = dialog(title, null, 'wide'), list = h('div', { class: 'res' }), di = diOf(planDay), p = mp(); let only = !!SLOT_BY[slot];
  const fit = r => mpFits(r, slot, di, p), inp = h('input', { class: 'in', type: 'search', placeholder: 'Caută o rețetă…', 'aria-label': 'Caută', oninput: () => draw() }), bar = h('div', { class: 'chip-grp' });
  const draw = () => {
    bar.replaceChildren(SLOT_BY[slot] ? chipT('Doar ce se potrivește preferințelor', only, () => { only = !only; draw(); }) : null,
      onText ? ['Mănânc în oraș', 'Resturi din frigider', 'Comandăm mâncare'].map(t => chipT(t, false, () => { d.close(); onText(t); })) : null);
    const q = fold(inp.value.trim()), all = pool().filter(r => (!q || hayOf(r).includes(q)) && (!only || fit(r))).sort((a, b) => (S.fav[b.n] ? 1 : 0) - (S.fav[a.n] ? 1 : 0) || a.rk - b.rk);
    list.replaceChildren(all.slice(0, 60).map(r => h('button', { type: 'button', class: 'it', onclick: () => { d.close(); onPick(r.n); } }, thumb(r, 'sm'), h('span', { class: 'grow' }, h('b', {}, r.title), h('small', {}, DIETS[r.diet] + ' · ' + r.minutes + ' min')), S.fav[r.n] ? h('small', {}, '♥') : null)),
      all.length ? null : h('div', { class: 'empty' }, only ? 'Nicio rețetă potrivită. Oprește filtrul de mai sus ca să vezi toate rețetele.' : 'Nimic găsit'),
      q && onText ? h('button', { type: 'button', class: 'it', onclick: () => { d.close(); onText(inp.value.trim()); } }, ic('plus', 16), h('span', { class: 'grow' }, tf('Adaugă ca text: „{0}”', inp.value.trim()))) : null);
  };
  d.body.append(inp, bar, list); draw(); if (!isMobile()) inp.focus();
}
function addToPlanPrompt(r) {
  let wk = weekKey(0), di = diOf(todayStr()), k = r.meal === 'mic dejun' ? 'b' : SIDE_CATS.has(r.cat) || r.cat === 'gustari' ? 's' : 'd', sv = mp().people;
  const d = dialog('Pune în plan', r.title), where = h('div', { class: 'mp-form' });
  const draw = () => where.replaceChildren(segm([[weekKey(0), 'Săptămâna aceasta'], [weekKey(1), 'Săptămâna viitoare']], wk, v => { wk = v; draw(); }), dayChips(wk, di, v => { di = v; draw(); }), segm(SLOTS, k, v => { k = v; draw(); }, 'wrap'));
  draw(); d.body.append(where, h('div', { class: 'mt' }, fld('Porții', stepper(sv, v => { sv = v; }, 'Porții'))),
    h('div', { class: 'mp-foot' }, h('button', { class: 'btn pri', onclick: () => { addEntry(wk, di, k, { id: r.n, sv }); d.close(); updateBadges(); toast(tf('Pus în plan: {0} · {1}', RO_DAYS[di], SLOT_BY[k][1]), { label: 'Vezi planul', fn: () => { planDay = dayOf(wk, di); go(''); } }); } }, 'Adaugă în plan')));
}
const dayChips = (wk, di, on) => h('div', { class: 'chip-grp' }, RO_DAYS_S.map((n, i) => chipT(n + ' ' + parseYmd(dayOf(wk, i)).getDate(), i === di, () => on(i))));
function openEntry(wk, x) {
  const { e, r } = x, d = dialog(r ? r.title : e.txt, RO_DAYS[x.di] + ' · ' + tr(SLOT_BY[x.k][1]), 'wide'), done = fn => () => { fn(); d.close(); planRefresh(); };
  const leftAt = planMeals(wk).some(y => y.e.src === e.u);
  if (r) d.body.append(e.left ? h('p', { class: 'muted' }, 'Resturi: porțiile sunt deja incluse în masa gătită, deci nu se cumpără și nu se gătesc din nou.') : fld('Porții', stepper(e.sv, v => { e.sv = v; save(); planRefresh(); }, 'Porții')),
    h('div', { class: 'row mt' }, h('a', { class: 'btn pri', href: '#/reteta/' + r.n + '?sv=' + e.sv }, ic('play'), 'Deschide rețeta'), h('button', { class: 'btn', onclick: done(() => toggleDone(wk, x)) }, ic('check'), e.done ? 'Nu e gătită' : e.left ? 'Mâncată' : 'Gătită'),
      h('button', { class: 'btn', onclick: done(() => { if (e.lock) delete e.lock; else e.lock = true; save(); }) }, e.lock ? 'Deblochează' : 'Blochează la regenerare'),
      !e.left && !leftAt && x.di < 6 ? h('button', { class: 'btn', onclick: done(() => { addLeftover(wk, x.di, e); toast('Porții dublate; resturile sunt la prânzul de a doua zi'); }) }, 'Gătesc dublu, pentru mâine') : null));
  let di = x.di, k = x.k; const mv = h('div', { class: 'mp-form' });
  const draw = () => mv.replaceChildren(dayChips(wk, di, v => { di = v; draw(); }), segm(SLOTS, k, v => { k = v; draw(); }, 'wrap'));
  draw();
  d.body.append(h('h4', {}, 'Mută sau copiază'), mv, h('div', { class: 'row mt' }, h('button', { class: 'btn', onclick: done(() => moveEntry(wk, e, di, k)) }, 'Mută'), h('button', { class: 'btn', onclick: done(() => addEntry(wk, di, k, r ? { id: r.n, sv: e.left ? mp().people : e.sv } : { txt: e.txt })) }, 'Copiază'), h('span', { class: 'sp' }), h('button', { class: 'btn danger', onclick: () => { d.close(); withUndo(wk, () => dropEntry(wk, e), 'Masă scoasă din plan'); planRefresh(); } }, ic('trash', 14), 'Scoate')));
  if (r) { const c0 = mpContext(wk), fresh = mpRank(x.k, x.di, mp(), c0, r.n), alt = fresh.concat(mpRank(x.k, x.di, mp(), Object.assign({}, c0, { used: {} }), r.n).filter(a => !fresh.includes(a))).slice(0, 6);
    d.body.append(h('h4', {}, 'Pune altceva în loc'), h('div', { class: 'res alt' }, alt.map(a => h('button', { type: 'button', class: 'it', onclick: done(() => setRecipe(wk, e, a.n)) }, thumb(a, 'sm'), h('span', { class: 'grow' }, h('b', {}, a.title), h('small', {}, DIETS[a.diet] + ' · ' + a.minutes + ' min'))))),
      h('button', { class: 'btn', onclick: () => { d.close(); pickRecipe('Pune altceva în loc', x.k, n => { setRecipe(wk, e, n); planRefresh(); }); } }, ic('search', 14), 'Caută altă rețetă')); }
}
function moveEntry(wk, e, di, k) { const x = findBy(wk, y => y === e); if (!x) return; const a = slotArr(wk, x.di, x.k); a.splice(a.indexOf(e), 1); slotArr(wk, di, k).push(e); save(); }

/* ---------- șabloane · export ---------- */
function clonePlan(src) {
  const ids = {}, o = JSON.parse(JSON.stringify(src || {})); const all = []; Object.values(o).forEach(d => Object.values(d).forEach(a => all.push(...a)));
  all.forEach(e => { ids[e.u] = uid(); }); all.forEach(e => { e.u = ids[e.u]; if (e.src) { e.src = ids[e.src]; if (!e.src) { delete e.src; delete e.left; } } delete e.done; delete e.lock; }); return o;
}
function applyPlan(wk, src) { const o = clonePlan(src); for (let di = 0; di < 7; di++) { if (isPast(wk, di)) continue; const w = S.plan[wk] = S.plan[wk] || {}; if (o[di]) w[di] = o[di]; else delete w[di]; }
  planMeals(wk).forEach(x => { if (x.e.left && !findBy(wk, y => y.u === x.e.src)) { delete x.e.left; delete x.e.src; } }); save(); }
function openTemplates(wk) {
  const d = dialog('Șabloane', 'Salvează o săptămână reușită și refolosește-o oricând'), prev = ymd(addDays(parseYmd(wk), -7)), box = h('div', { class: 'mp-form' }), nm = h('input', { class: 'in grow', maxlength: 40, placeholder: 'Numele șablonului', 'aria-label': 'Numele șablonului' });
  const use = src => () => { d.close(); withUndo(wk, () => applyPlan(wk, src), 'Planul a fost aplicat'); planRefresh(); };
  const draw = () => box.replaceChildren(
    h('div', { class: 'row' }, nm, h('button', { class: 'btn', disabled: !planMeals(wk).length, onclick: () => { S.tpl = (S.tpl || []).concat({ name: nm.value.trim() || fmtDay(parseYmd(wk)), d: clonePlan(S.plan[wk]) }); nm.value = ''; save(); draw(); } }, 'Salvează săptămâna')),
    h('button', { class: 'btn', disabled: !planMeals(prev).length, onclick: use(S.plan[prev]) }, ic('copy', 14), 'Copiază săptămâna anterioară'),
    (S.tpl || []).map((t, i) => h('div', { class: 'tpl' }, h('div', { class: 'grow' }, h('b', { class: 'notr' }, t.name), h('small', { class: 'muted' }, tf('Mese: {0}', Object.values(t.d).reduce((a, x) => a + Object.values(x).reduce((b, y) => b + y.length, 0), 0)))), h('button', { class: 'btn sm pri', onclick: use(t.d) }, 'Aplică'), h('button', { class: 'ib', 'aria-label': 'Șterge șablonul', onclick: () => { S.tpl.splice(i, 1); save(); draw(); } }, ic('trash', 14)))),
    (S.tpl || []).length ? null : h('p', { class: 'muted' }, 'Încă nu ai șabloane.'), impact('o săptămână care a mers bine se repetă din două atingeri, fără să mai alegi fiecare masă.'));
  draw(); d.body.append(box);
}
function planText(wk) {
  const by = planMeals(wk), out = [];
  for (let i = 0; i < 7; i++) { const a = by.filter(x => x.di === i); if (a.length) out.push(fmtDay(parseYmd(dayOf(wk, i))) + '\n' + a.map(x => '• ' + tr(SLOT_BY[x.k][1]) + ': ' + tr(x.r ? x.r.title : x.e.txt) + (x.e.left ? ' (' + tr('resturi') + ')' : '')).join('\n')); }
  return out.join('\n\n');
}
function exportIcs(wk) {
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'), p2 = d => ymd(d).replace(/-/g, '') + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  const foldL = l => { const c = [...l], o = []; while (c.length) o.push(c.splice(0, o.length ? 36 : 37).join('')); return o.join('\r\n '); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dashivo//Meal planner//RO', 'CALSCALE:GREGORIAN'];
  planMeals(wk).forEach(x => { const a = parseYmd(dayOf(wk, x.di)); a.setHours(...SLOT_TIME[x.k]); const b = new Date(a); b.setMinutes(b.getMinutes() + 45);
    L.push('BEGIN:VEVENT', 'UID:' + x.e.u + '-' + wk + '@dashivo', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + p2(a), 'DTEND:' + p2(b), 'SUMMARY:' + esc(tr(SLOT_BY[x.k][1]) + ': ' + tr(x.r ? x.r.title : x.e.txt)));
    if (x.r) L.push('DESCRIPTION:' + esc(x.r.ings.map(i => tr(fmtIng(i, x.e.sv / (x.r.servings || 1)))).join('\n') + '\n\n' + location.href.split('#')[0] + '#/reteta/' + x.r.n + '?sv=' + x.e.sv)); L.push('END:VEVENT'); });
  L.push('END:VCALENDAR');
  const a = h('a', { href: URL.createObjectURL(new Blob([L.map(foldL).join('\r\n') + '\r\n'], { type: 'text/calendar' })), download: 'meal-plan-' + wk + '.ics' }); document.body.append(a); a.click(); a.remove();
}
function openMore(wk) {
  const d = dialog('Mai multe'), n = planMeals(wk).length, b = (i, l, fn, c) => h('button', { class: 'btn ' + (c || ''), disabled: !n && i !== 'list', onclick: () => { d.close(); fn(); } }, ic(i), l);
  d.body.append(h('div', { class: 'mp-form' }, b('list', 'Șabloane', () => openTemplates(wk)), b('cal', 'Salvează în calendarul telefonului (.ics)', () => exportIcs(wk)), b('share', 'Trimite meniul', () => shareText(tr('Meniul săptămânii'), planText(wk))), b('print', 'Tipărește săptămâna', () => { S.planView = 'w'; save(); planRefresh(); setTimeout(() => print(), 200); }),
    b('trash', 'Golește săptămâna', () => { withUndo(wk, () => { delete S.plan[wk]; save(); }, 'Săptămâna a fost golită'); planRefresh(); }, 'danger')));
}

/* ---------- pagina ---------- */
function planRefresh() { if (parseRoute().name !== '') { updateBadges(); return; } const y = scrollY; mount(pagePlan()); scrollTo(0, y); }
let dragE = null;
function mealCard(wk, x, big) {
  const { e, r } = x;
  if (!r) return h('div', { class: 'meal txt', draggable: 'true', ondragstart: () => { dragE = e; } }, h('span', { class: 'grow' }, '🍽️ ', h('span', {}, e.txt)), h('button', { class: 'ib sm', 'aria-label': 'Opțiuni', onclick: () => openEntry(wk, x) }, ic('cog', 13)));
  return h('div', { class: 'meal' + (big ? ' big' : '') + (e.done ? ' done' : ''), draggable: 'true', ondragstart: ev => { dragE = e; ev.dataTransfer.effectAllowed = 'move'; }, ondragend: () => { dragE = null; } },
    h('a', { class: 'meal-a', href: '#/reteta/' + r.n + '?sv=' + e.sv, draggable: 'false' }, thumb(r, big ? 'md' : 'sm'), h('span', { class: 'meal-t' }, h('b', {}, r.title), h('small', {}, e.left ? 'resturi, doar încălzești' : tf('{0} min · porții: {1}', r.minutes, e.sv)))),
    h('div', { class: 'meal-b' }, e.lock ? h('span', { class: 'badge' }, 'blocată') : null, h('span', { class: 'sp' }),
      h('button', { class: 'ib sm' + (e.done ? ' on' : ''), title: e.left ? 'Mâncată' : 'Gătită', 'aria-label': e.left ? 'Mâncată' : 'Gătită', 'aria-pressed': String(!!e.done), onclick: () => { toggleDone(wk, x); planRefresh(); } }, ic('check', 13)),
      e.done ? null : h('button', { class: 'ib sm', title: 'Altă rețetă', 'aria-label': 'Altă rețetă', onclick: () => { const a = mpRank(x.k, x.di, mp(), mpContext(wk), r.n)[0]; if (!a) { toast('Nicio altă rețetă nu se potrivește preferințelor'); return; } withUndo(wk, () => setRecipe(wk, e, a.n), 'Rețetă schimbată'); planRefresh(); } }, ic('shuffle', 13)),
      h('button', { class: 'ib sm', title: 'Opțiuni', 'aria-label': 'Opțiuni', onclick: () => openEntry(wk, x) }, ic('cog', 13))));
}
function slotBox(wk, di, k, big) {
  const [, lab, em] = SLOT_BY[k], a = planMeals(wk).filter(x => x.di === di && x.k === k), add = () => { planDay = dayOf(wk, di); pickRecipe(tr(lab) + ' · ' + RO_DAYS[di], k, n => { addEntry(wk, di, k, { id: n }); planRefresh(); }, t => { addEntry(wk, di, k, { txt: t }); planRefresh(); }); };
  const box = h('div', { class: 'slot' + (a.length ? ' full' : '') }, h('div', { class: 'sl-l' }, h('span', {}, em + ' ', h('span', {}, lab)), a.length ? h('button', { class: 'sl-p', title: 'Adaugă încă un fel', 'aria-label': 'Adaugă încă un fel', onclick: add }, ic('plus', 13)) : null),
    a.length ? a.map(x => mealCard(wk, x, big)) : h('button', { class: 'slot-add', onclick: add }, ic('plus', 15), 'Adaugă'));
  box.addEventListener('dragover', e => { if (dragE) { e.preventDefault(); box.classList.add('over'); } }); box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', e => { e.preventDefault(); if (dragE) { moveEntry(wk, dragE, di, k); dragE = null; planRefresh(); } });
  return box;
}
const shownSlots = wk => { const p = mp(), m = planMeals(wk); return SLOTS.filter(([k]) => p.slots[k] || m.some(x => x.k === k)); };
function pagePlan() {
  const el = h('div', { class: 'page mp' }), wk = wkOf(planDay), sel = diOf(planDay), view = S.planView || (isMobile() ? 'd' : 'w'), meals = planMeals(wk), mon = parseYmd(wk), today = todayStr(), nowWk = wk === weekKey(0);
  const dMin = [0, 1, 2, 3, 4, 5, 6].map(i => meals.filter(x => x.di === i).reduce((a, x) => a + cookMin(x), 0)), tot = dMin.reduce((a, b) => a + b, 0), top = dMin.indexOf(Math.max(...dMin)), rec = meals.filter(x => x.r);
  const to = d => { planDay = d; planRefresh(); }, step = s => { const d = parseYmd(planDay); if (view === 'm') { d.setDate(1); d.setMonth(d.getMonth() + s); } else d.setDate(d.getDate() + s * (view === 'd' ? 1 : 7)); to(ymd(d)); };
  const lab = view === 'd' ? fmtDay(parseYmd(planDay)) : view === 'm' ? cap(RO_MONTHS[parseYmd(planDay).getMonth()]) + ' ' + parseYmd(planDay).getFullYear() : fmtDay(mon) + ' – ' + fmtDay(addDays(mon, 6));
  el.append(h('div', { class: 'card mp-bar' },
    h('div', { class: 'row mp-nav' }, segm([['d', 'Zi'], ['w', 'Săptămână'], ['m', 'Lună']], view, v => { S.planView = v; save(); planRefresh(); }), h('div', { class: 'mp-date' }, h('button', { class: 'ib', 'aria-label': 'Înapoi', onclick: () => step(-1) }, ic('left')), h('b', {}, lab), h('button', { class: 'ib', 'aria-label': 'Înainte', onclick: () => step(1) }, ic('right'))), planDay !== today ? h('button', { class: 'btn sm ghost', onclick: () => to(today) }, 'Azi') : null),
    h('div', { class: 'row mp-act' }, meals.length || view === 'm' ? h('button', { class: 'btn pri', onclick: openGenerator }, ic('wand'), 'Generează meniul') : null,
      h('button', { class: 'btn', disabled: !Object.keys(planNeeds(wk)).length, onclick: () => { syncCart(wk); planRefresh(); toast('Lista de cumpărături e la zi cu planul', { label: 'Deschide lista', fn: () => go('cumparaturi') }); } }, ic('cart'), cartSynced(wk) ? 'Lista e la zi' : 'Fă lista de cumpărături'), h('button', { class: 'btn', onclick: () => openMore(wk) }, ic('menu'), 'Mai multe'))));
  if (!meals.length && view !== 'm') {
    const ended = isPast(wk, 6);
    el.append(h('div', { class: 'card mp-start mt' }, h('h2', {}, ended ? 'Săptămâna aceasta s-a încheiat fără plan' : 'Ce mâncăm săptămâna asta?'), h('p', { class: 'muted' }, 'Alege preferințele, iar meniul se completează singur. Apoi schimbi ce vrei și ai lista de cumpărături gata.'), prefsForm(),
      h('div', { class: 'mp-foot' }, ended ? h('button', { class: 'btn pri lg', onclick: openGenerator }, ic('wand'), 'Generează meniul') : h('button', { class: 'btn pri lg', onclick: () => { if (!mp().days.length || !Object.values(mp().slots).some(Boolean)) { toast('Alege cel puțin o zi și o masă'); return; } runGenerator(wk, false); } }, ic('wand'), 'Generează meniul'),
        nowWk && sel > 0 ? h('button', { class: 'btn', onclick: () => { planDay = weekKey(1); runGenerator(planDay, false); } }, 'Planifică săptămâna viitoare') : null), nowWk && sel > 0 ? h('p', { class: 'muted mp-note' }, 'Săptămâna aceasta se completează doar de azi încolo.') : null));
  }
  if (meals.length && view !== 'm') {
    const sh = planShop(wk), dn = rec.filter(x => x.e.done).length;
    const sum = [h('div', { class: 'kpis mt' }, kpi('Mese planificate', meals.length, h('span', {}, tf('Gătite sau mâncate: {0}', dn))), kpi('Timp de gătit', tot + ' min', tf('în medie {0} min pe zi', Math.round(tot / new Set(meals.map(x => x.di)).size))), kpi('Cea mai plină zi', tot ? RO_DAYS[top] : '—', tot ? dMin[top] + ' min' : ''), kpi('Ingrediente de cumpărat', sh.total - sh.have, tf('Ai deja: {0}', sh.have))), impact(dMin[top] > 90 ? tf('{0} ai {1} min de gătit. Mută o masă în altă zi sau gătește dublu în ziua dinainte, ca să nu renunți la plan când ești obosit.', RO_DAYS[top], dMin[top]) : sh.total ? tf('{0} ingrediente apar în mai multe rețete, deci le cumperi o dată și le folosești până la capăt, cu mai puțină risipă.', sh.shared) : 'mesele rămase sunt gata sau nu cer cumpărături, deci nu mai ai drumuri la magazin pentru planul acesta.')];
    if (!isMobile()) el.append(sum);
    const dayN = (i) => h('button', { class: 'dstrip-b' + (i === sel ? ' on' : '') + (dayOf(wk, i) === today ? ' today' : ''), 'aria-pressed': String(i === sel), onclick: () => to(dayOf(wk, i)) }, h('small', {}, RO_DAYS_S[i]), h('b', {}, parseYmd(dayOf(wk, i)).getDate()), h('i', { class: meals.some(x => x.di === i) ? 'has' : '' }));
    if (view === 'd') el.append(h('div', { class: 'dstrip mt' }, [0, 1, 2, 3, 4, 5, 6].map(dayN)), h('div', { class: 'card mt mp-day' }, h('div', { class: 'pd-h' }, h('b', {}, RO_DAYS[sel]), h('span', {}, tf('{0} min de gătit', dMin[sel]))), shownSlots(wk).map(([k]) => slotBox(wk, sel, k, true))));
    else { const g = h('div', { class: 'plan-g mt' });
      for (let i = 0; i < 7; i++) g.append(h('div', { class: 'card plan-d' + (dayOf(wk, i) === today ? ' today' : isPast(wk, i) ? ' past' : '') }, h('div', { class: 'pd-h' }, h('b', {}, RO_DAYS[i] + ' ' + parseYmd(dayOf(wk, i)).getDate()), h('span', {}, dMin[i] ? dMin[i] + ' min' : '')), h('div', { class: 'pbar' }, h('i', { style: { width: Math.min(100, dMin[i] / Math.max(60, dMin[top]) * 100) + '%' } })), shownSlots(wk).map(([k]) => slotBox(wk, i, k))));
      el.append(g); }
    if (isMobile()) el.append(sum);
  }
  if (view === 'm') {
    const first = parseYmd(planDay); first.setDate(1); const m = first.getMonth(), s = mondayOf(first), g = h('div', { class: 'card mp-month mt' }, RO_DAYS_S.map(d => h('div', { class: 'mm-h' }, d))); let n = 0, nd = 0;
    for (let i = 0; i < 42; i++) { const d = addDays(s, i), key = ymd(d); if (i >= 35 && i % 7 === 0 && d.getMonth() !== m) break; const a = planMeals(wkOf(key)).filter(x => x.di === diOf(key)); if (d.getMonth() === m && a.length) { n += a.length; nd++; }
      g.append(h('button', { class: 'mm-d' + (d.getMonth() !== m ? ' out' : '') + (key === today ? ' today' : ''), 'aria-label': tf('{0} · mese: {1}', fmtDay(d), a.length), onclick: () => { S.planView = 'd'; save(); to(key); } }, h('b', {}, d.getDate()), h('span', { class: 'mm-t' }, a.filter(x => x.r).slice(0, 4).map(x => thumb(x.r, 'xs'))), a.length ? h('small', {}, a.length) : null)); }
    el.append(g, impact(nd ? tf('ai mese planificate în {0} zile din lună. Zilele goale sunt cele în care ajungi cel mai ușor să comanzi sau să improvizezi.', nd) : 'luna e goală. Apasă pe o zi ca să începi; chiar și trei cine planificate pe săptămână scurtează cumpărăturile.'));
  }
  return { title: 'Meal planner', sub: 'Planifici mesele, primești lista de cumpărături', el };
}
