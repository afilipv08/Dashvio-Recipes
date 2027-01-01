'use strict';
/* ================= Pagini: Acasă · Rețete · Detaliu ================= */
let sugOffset = 0;
function suggestion() {
  const p = mealPool(); if (!p.length) return null;
  const today = todayStr(), seed = hashStr(today);
  const ranked = p.slice().sort((a, b) => (isCooked(a) - isCooked(b)) || ((hashStr(a.title + today) % 997) - (hashStr(b.title + today) % 997)));
  return ranked[(sugOffset) % Math.min(ranked.length, 12)];
}
function kpi(label, value, sub, hot) { return h('div', { class: 'card kpi' + (hot ? ' hot' : '') }, h('div', { class: 'l' }, label), h('div', { class: 'v' }, value), h('div', { class: 's' }, sub)); }
function miniCard(r) {
  return h('a', { class: 'mini-r', href: '#/reteta/' + r.n }, thumb(r), h('div', {}, h('b', {}, r.title), h('small', {}, (r.minutes ? r.minutes + ' min · ' : '') + DIETS[r.diet])));
}
function pageHome() {
  const el = h('div', { class: 'page' });
  const hr = new Date().getHours(), greet = hr < 11 ? 'Bună dimineața' : hr < 18 ? 'Bună ziua' : 'Bună seara';
  const total = DATA.length, cooked = DATA.filter(isCooked).length, favs = DATA.filter(r => S.fav[r.n]).length;
  const mins = DATA.filter(r => r.minutes).map(r => r.minutes), avg = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
  const cartN = Object.keys(S.cart).length;
  const quickN = DATA.filter(r => r.minutes && r.minutes <= 10).length, nc = DATA.filter(r => r.nocook).length, nCooked = cooked;
  el.append(h('div', { class: 'kpis' },
    kpi('Rețete', total, tf('{0} din Notion, {1} cu sursă, {2} compuse de Claude', META.notion_count, META.src_count, META.sug_count)), kpi('Gătite', cooked + '/' + total, h('div', { class: 'pbar g grow' }, h('i', { style: { width: (cooked / total * 100) + '%' } }))),
    kpi('Favorite', favs, 'marcate cu ♥'), kpi('Timp mediu', avg + ' min', quickN + ' rețete ≤ 10 min'),
    kpi('Lista de cumpărături', cartN, cartN ? h('a', { href: '#/cumparaturi' }, 'deschide lista →') : 'goală', cartN > 0)));
  el.append(impact(quickN + ' din ' + total + ' rețete se fac în cel mult 10 minute și ' + nc + ' nu cer deloc foc: ai mereu o variantă pentru zilele fără timp. Doar ' + nCooked + ' au fost gătite până acum, deci majoritatea meniului încă nu e testată; notează ce gătești ca să vezi ce merită repetat.'));

  const sug = suggestion();
  const box = h('div', { class: 'card hero-c mt' });
  const fill = () => {
    const r = suggestion(); box.replaceChildren();
    if (!r) { box.append(h('div', { class: 'empty' }, 'Toate rețetele sunt excluse de filtrele tale de ingrediente.')); return; }
    box.append(h('div', { class: 'hero-grid' }, thumb(r, 'big'), h('div', { class: 'hero-b' },
      h('div', { class: 'eyebrow' }, greet + ', Filip · Ce gătești azi?'), h('h2', {}, r.title),
      h('div', { class: 'chips-r' }, r.minutes ? h('span', { class: 'badge', style: { '--c': 'var(--info)' } }, ic('clock', 12), r.minutes + ' min') : null, h('span', { class: 'badge', style: { '--c': 'var(--good)' } }, DIETS[r.diet]), r.nocook ? h('span', { class: 'badge' }, 'fără foc') : null, isCooked(r) ? h('span', { class: 'badge', style: { '--c': 'var(--accent)' } }, ic('check', 12), 'gătită') : h('span', { class: 'badge', style: { '--c': 'var(--warn)' } }, 'încă negătită')),
      h('p', { class: 'muted' }, r.ingredients.slice(0, 6).join(' · ') + (r.ingredients.length > 6 ? ' …' : '')),
      h('div', { class: 'row' }, h('a', { class: 'btn pri', href: '#/reteta/' + r.n }, ic('play'), 'Deschide rețeta'),
        h('button', { class: 'btn', onclick: () => { sugOffset++; fill(); } }, ic('shuffle'), 'Altă idee'),
        h('button', { class: 'btn', onclick: () => addToPlanPrompt(r) }, ic('cal'), 'Pune în plan')))));
  };
  fill(); el.append(box);

  const g = h('div', { class: 'grid mt' });
  const quick = DATA.filter(r => r.minutes && r.minutes <= 10 && !excluded(r)).sort((a, b) => a.minutes - b.minutes || a.n - b.n).slice(0, 6);
  const quickCard = h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Rapide, sub 10 minute'), h('p', {}, 'Când nu ai timp')), h('span', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/retete?t=10' }, 'Vezi toate')), h('div', { class: 'mini-list wide' }, quick.map(miniCard)));
  g.append(quickCard);
  g.append(h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Secțiuni'), h('p', {}, 'Răsfoiește rețetele după tipul de preparat'))),
    h('div', { class: 'cat-tiles' }, CATS.map(c => { const n = DATA.filter(r => r.cat === c.id && !excluded(r)).length; return h('a', { class: 'cat-tile' + (n ? '' : ' zero'), href: '#/retete?s=' + c.id }, h('span', { class: 'ct-em' }, c.em), h('b', {}, c.l), h('small', {}, n ? n + (n === 1 ? ' rețetă' : ' rețete') : 'în curând')); }))));
  const prot = {}; DATA.forEach(r => (r.proteins.length ? r.proteins.slice(0, 1) : ['alte legume']).forEach(p => prot[p] = (prot[p] || 0) + 1));
  const protItems = Object.entries(prot).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l: cap(l), v }));
  const tb = [['≤ 5 min', 0, 5], ['6–10', 6, 10], ['11–15', 11, 15], ['16–20', 16, 20], ['21–25', 21, 25], ['> 25', 26, 999]].map(([l, a, b]) => ({ l, v: DATA.filter(r => r.minutes && r.minutes >= a && r.minutes <= b).length }));
  g.append(h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Sursa principală de proteine'), h('p', {}, 'Prima proteină din fiecare rețetă'))), donut(protItems, total, 'rețete')),
    h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Cât durează'), h('p', {}, 'Rețete pe intervale de timp'))), bars(tb)));
  const todo = pool().filter(r => !isCooked(r)).sort((a, b) => hashStr(a.title + todayStr()) - hashStr(b.title + todayStr())).slice(0, 6);
  g.append(h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'De încercat'), h('p', {}, 'Rețete negătite încă, alese pentru azi')), h('span', { class: 'sp' }), h('button', { class: 'btn sm', onclick: () => go('reteta/' + todo[Math.floor(Math.random() * todo.length)].n) }, ic('shuffle'), 'Surprinde-mă')), h('div', { class: 'mini-list wide' }, todo.map(miniCard))));
  el.append(g);
  return { title: 'Descoperă', sub: DATA.length + ' rețete · ' + fmtLong(todayStr()), el };
}

/* ---------- Rețete: filtre avansate ---------- */
const newF = () => ({ src: '', cat: '', q: '', diet: new Set(), prot: new Set(), meal: new Set(), cuisine: new Set(), level: new Set(), meth: new Set(), flag: new Set(),
  inc: [], incAny: false, exc: [], time: 0, ingMax: 0, servMin: 0, rateMin: 0, nocook: false, fav: false, cooked: '', pantry: '' });
const F = newF();
const resetF = () => Object.assign(F, newF());
const cloneF = f => { const c = Object.assign({}, f); for (const k in c) { if (c[k] instanceof Set) c[k] = new Set(c[k]); else if (Array.isArray(c[k])) c[k] = c[k].slice(); } return c; };
const serF = f => { const o = {}; for (const k in f) { if (k === 'cat') continue; const v = f[k]; if (v instanceof Set) { if (v.size) o[k] = [...v]; } else if (Array.isArray(v)) { if (v.length) o[k] = v.slice(); } else if (v) o[k] = v; } return o; };
const desF = o => { const f = newF(); for (const k in o) { if (f[k] instanceof Set) f[k] = new Set(o[k]); else f[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; } return f; };
const METHODS_ALL = ['cuptor', 'tigaie', 'fierbere', 'grătar', 'friteuză', 'blender', 'fără foc'];
const FLAGS_ALL = ['fără gluten', 'fără lactoză', 'fără ouă', 'fără nuci', 'fără zahăr adăugat', 'picant'];
const MEAL_ORDER = ['mic dejun', 'prânz / cină', 'desert', 'băutură', 'patiserie', 'conserve'];
const MEALS = MEAL_ORDER.filter(m => DATA.some(r => r.meal === m));
const STOPS = { time: [0, 5, 10, 15, 20, 30, 45, 60, 90, 120], ing: [0, 4, 5, 6, 8, 10, 12, 15], serv: [0, 2, 4, 6, 8], rate: [0, 3, 4, 5] };
const PRESETS = [
  { l: '⚡ Rapid & ușor', f: { time: 20, level: ['Ușor'] }, why: 'cina de după o zi de lucru' },
  { l: '🌱 Vegetal sub 30 min', f: { diet: ['vegan'], time: 30 }, why: 'fără carne, fără lactate, rapid' },
  { l: '🥗 Fără foc sub 15 min', f: { nocook: true, time: 15 }, why: 'nu pornești aragazul' },
  { l: '🌾 Fără gluten', f: { flag: ['fără gluten'] }, why: 'după ingrediente, orientativ' },
  { l: '🥛 Fără lactoză și ouă', f: { flag: ['fără lactoză', 'fără ouă'] }, why: 'alergii sau intoleranțe' },
  { l: '🌶️ Picante la cuptor', f: { flag: ['picant'], meth: ['cuptor'] }, why: 'gust intens, mâinile libere' },
  { l: '🛒 Maxim 6 ingrediente', f: { ingMax: 6 }, why: 'listă scurtă, cost mic' },
  { l: '👨‍👩‍👧 Pentru 4+ porții', f: { servMin: 4 }, why: 'masă în familie sau meal prep' },
  { l: '🏆 Pentru oaspeți', f: { level: ['Avansat'], servMin: 4 }, why: 'impresionează fără improvizații' },
  { l: '🧊 Din frigider acum', f: { pantry: '0' }, why: 'ai deja tot ce trebuie' }
];
const ingIndex = new Map();
const ingOf = r => { const k = r.n + I18N.lang; let x = ingIndex.get(k); if (!x) { x = [...new Set(r.ings.flatMap(i => I18N.lang === 'ro' ? [fold(i.canon)] : [fold(i.canon), fold(tr(i.canon))]))]; ingIndex.set(k, x); } return x; };
const ING_TOP = (() => { const m = {}; DATA.forEach(r => new Set(r.ings.map(i => i.canon)).forEach(c => { m[c] = (m[c] || 0) + 1; })); return Object.entries(m).filter(([c, n]) => n >= 2 && !/^apă|^sare|^piper/.test(c)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ro')).slice(0, 320).map(x => x[0]); })();
const hayIndex = new Map();
const hayOf = r => { const k = r.n + I18N.lang; let x = hayIndex.get(k); if (!x) { x = fold(r.title + ' ' + r.ingredients.join(' ') + ' ' + (r.cuisine || '') + ' ' + r.n + (I18N.lang === 'ro' ? '' : ' ' + tr(r.title) + ' ' + r.ings.map(i => tr(i.canon)).join(' ') + ' ' + tr(r.cuisine || ''))); hayIndex.set(k, x); } return x; };
function pantryInfo(r) {
  const need = new Set(r.ings.filter(i => !i.optional && i.aisle !== 'apa' && !(S.staples && isStaple(i))).map(i => i.canon));
  const miss = [...need].filter(c => !S.pantry[c]);
  return { miss, pct: need.size ? 1 - miss.length / need.size : 1 };
}
function applyHashFilters() {
  const q = location.hash.split('?')[1]; if (!q) return;
  const p = new URLSearchParams(q); if (p.get('t')) F.time = +p.get('t'); if (p.get('f')) F.fav = true; if (p.get('q')) F.q = p.get('q'); if (p.has('s')) F.cat = p.get('s');
  if (p.get('c')) F.cuisine.add(p.get('c')); if (p.get('l')) F.level.add(p.get('l')); if (p.get('m')) F.meth.add(p.get('m')); if (p.get('g')) F.flag.add(p.get('g')); if (p.get('d')) F.diet.add(p.get('d'));
  history.replaceState(null, '', '#/retete');
}
function matches(r, f, words) {
  if (excluded(r)) return false;
  if (f.src === 'sug' && !r.suggested) return false;
  if (f.src === 'notion' && !r.notion) return false;
  if (f.src === 'src' && !r.source) return false;
  if (f.diet.size && !f.diet.has(r.diet)) return false;
  if (f.prot.size && !r.proteins.some(p => f.prot.has(p))) return false;
  if (f.time && !(r.minutes && r.minutes <= f.time)) return false;
  if (f.meal.size && !f.meal.has(r.meal)) return false;
  if (f.cuisine.size && !f.cuisine.has(r.cuisine)) return false;
  if (f.level.size && !f.level.has(r.level)) return false;
  if (f.meth.size && !r.methods.some(m => f.meth.has(m))) return false;
  if (f.flag.size) for (const x of f.flag) if (!r.flags.includes(x)) return false;
  if (f.ingMax && r.ings.length > f.ingMax) return false;
  if (f.servMin && (r.servings || 0) < f.servMin) return false;
  if (f.rateMin && (S.rating[r.n] || 0) < f.rateMin) return false;
  if (f.nocook && !r.nocook) return false;
  if (f.fav && !S.fav[r.n]) return false;
  if (f.cooked === 'da' && !isCooked(r)) return false;
  if (f.cooked === 'nu' && isCooked(r)) return false;
  if (f.inc.length || f.exc.length) {
    const ic = ingOf(r), has = t => ic.some(c => c.includes(t));
    if (f.inc.length) { const t = f.inc.map(fold); if (f.incAny ? !t.some(has) : !t.every(has)) return false; }
    if (f.exc.length && f.exc.some(x => has(fold(x)))) return false;
  }
  if (f.pantry !== '' && (!Object.values(S.pantry).some(Boolean) || pantryInfo(r).miss.length > +f.pantry)) return false;
  if (words && words.length) { const hay = hayOf(r) + ' ' + fold(S.notes[r.n] || ''); if (!words.every(w => hay.includes(w))) return false; }
  return true;
}
const wordsOf = f => fold(f.q.trim()).split(/\s+/).filter(Boolean);
const countF = f => { const w = wordsOf(f); let n = 0; for (const r of DATA) if ((!f.cat || r.cat === f.cat) && matches(r, f, w)) n++; return n; };
function filtered(f = F) {
  const w = wordsOf(f), list = DATA.filter(r => (!f.cat || r.cat === f.cat) && matches(r, f, w));
  const cmp = { n: (a, b) => a.n - b.n, nume: (a, b) => a.title.localeCompare(b.title, 'ro'), timp: (a, b) => (a.minutes || 999) - (b.minutes || 999) || a.n - b.n,
    rating: (a, b) => (S.rating[b.n] || 0) - (S.rating[a.n] || 0) || a.n - b.n, recent: (a, b) => (lastCooked(b) || '').localeCompare(lastCooked(a) || '') || a.n - b.n,
    ingr: (a, b) => a.ings.length - b.ings.length || a.n - b.n }[S.sort] || ((a, b) => a.n - b.n);
  return list.sort(cmp);
}
/* fiecare filtru activ → o „pastilă” cu etichetă și o funcție care îl scoate dintr-o copie a lui F */
function pillsOf(f) {
  const P = [], add = (label, clear) => P.push({ label, clear });
  f.diet.forEach(v => add(DIETS[v] || v, g => g.diet.delete(v)));
  f.prot.forEach(v => add('proteină: ' + v, g => g.prot.delete(v)));
  f.meal.forEach(v => add(cap(v), g => g.meal.delete(v)));
  f.cuisine.forEach(v => add(v, g => g.cuisine.delete(v)));
  f.level.forEach(v => add(v, g => g.level.delete(v)));
  f.meth.forEach(v => add('metodă: ' + v, g => g.meth.delete(v)));
  f.flag.forEach(v => add(v, g => g.flag.delete(v)));
  f.inc.forEach(v => add('cu ' + v, g => { g.inc = g.inc.filter(x => x !== v); }));
  f.exc.forEach(v => add('fără ' + v, g => { g.exc = g.exc.filter(x => x !== v); }));
  if (f.time) add('≤ ' + f.time + ' min', g => { g.time = 0; });
  if (f.ingMax) add('≤ ' + f.ingMax + ' ingrediente', g => { g.ingMax = 0; });
  if (f.servMin) add('≥ ' + f.servMin + ' porții', g => { g.servMin = 0; });
  if (f.rateMin) add('nota ≥ ' + f.rateMin + ' ★', g => { g.rateMin = 0; });
  if (f.nocook) add('fără foc', g => { g.nocook = false; });
  if (f.fav) add('♥ favorite', g => { g.fav = false; });
  if (f.cooked) add(f.cooked === 'da' ? 'gătite' : 'negătite', g => { g.cooked = ''; });
  if (f.src) add(f.src === 'sug' ? 'compuse de Claude' : f.src === 'src' ? 'cu sursă' : 'din Notion', g => { g.src = ''; });
  if (f.pantry !== '') add(f.pantry === '0' ? 'am tot în frigider' : 'lipsesc ≤ ' + f.pantry, g => { g.pantry = ''; });
  if (f.q.trim()) add('„' + f.q.trim() + '”', g => { g.q = ''; });
  return P;
}
/* ce se întâmplă dacă scoți fiecare filtru pe rând: arată care taie cel mai mult */
function impactOf(f, n, total) {
  const P = pillsOf(f), sec = f.cat ? tf('în secțiunea „{0}”', CAT_BY[f.cat].l) : tr('în tot meniul');
  if (!P.length) return tf('nu ai niciun filtru activ, deci vezi toate cele {0} rețete {1}. Fiecare filtru nou îngustează lista; vezi aici cât taie.', n, sec);
  const res = P.map(p => { const g = cloneF(f); p.clear(g); return { p, c: countF(g) }; }).sort((a, b) => b.c - a.c);
  const top = res[0], pct = total ? Math.round(n / total * 100) : 0;
  if (!n) return tf('niciun rezultat {0}. Scoate „{1}” și ai {2} rețete', sec, top.p.label, top.c) + (res[1] && res[1].c > top.c / 2 ? tf('; sau „{0}” ({1}).', res[1].p.label, res[1].c) : '.');
  const nr = tf(n === 1 ? '{0} rețetă' : '{0} rețete', n);
  if (top.c === n) return tf('{0} ({1}% din {2}) {3}. Filtrele nu se suprapun cu niciun efect: oricare l-ai scoate, lista rămâne la fel, deci poți sta liniștit cu toate.', nr, pct, total, sec);
  return tf('{0} ({1}% din {2}) {3}. Cel mai strict filtru este „{4}”: fără el ai {5} (+{6}).', nr, pct, total, sec, String(top.p.label).replace(/^„|”$/g, ''), top.c, top.c - n) + (n <= 3 ? ' ' + tr('Lista e foarte scurtă; relaxează-l ca să ai de ales.') : '');
}
function rcard(r, listMode) {
  const cooked = isCooked(r);
  const actions = h('div', { class: 'rc-act' },
    h('button', { class: 'ib' + (S.fav[r.n] ? ' on fav' : ''), title: 'Favorită', 'aria-label': 'Favorită', onclick: e => { e.stopPropagation(); toggleFav(r.n); e.currentTarget.classList.toggle('on'); e.currentTarget.classList.toggle('fav'); } }, ic('heart')),
    h('button', { class: 'ib' + (S.cart[r.n] ? ' on' : ''), title: 'Listă de cumpărături', 'aria-label': 'Listă de cumpărături', onclick: e => { e.stopPropagation(); toggleCart(r.n); e.currentTarget.classList.toggle('on', !!S.cart[r.n]); } }, ic('cart')),
    h('button', { class: 'ib', title: 'Pune în plan', 'aria-label': 'Pune în plan', onclick: e => { e.stopPropagation(); addToPlanPrompt(r); } }, ic('cal')));
  return h('article', { class: 'card rcard' + (listMode ? ' lst' : ''), tabindex: 0, onclick: () => go('reteta/' + r.n), onkeydown: e => { if (e.key === 'Enter') go('reteta/' + r.n); } },
    h('div', { class: 'rc-img' }, thumb(r), h('span', { class: 'rc-n' }, pad(r.n)), cooked ? h('span', { class: 'rc-ok', title: 'Gătită' }, ic('check', 14)) : null, r.minutes ? h('span', { class: 'rc-t' }, ic('clock', 11), r.minutes + ' min') : null),
    h('div', { class: 'rc-b' }, h('h3', {}, r.title),
      h('div', { class: 'rc-tags' }, h('span', { class: 'tg d-' + r.diet.replace('ș', 's') }, DIETS[r.diet]), r.proteins.slice(0, 2).map(p => h('span', { class: 'tg' }, p)), r.nocook ? h('span', { class: 'tg' }, 'fără foc') : null, r.flags.includes('picant') ? h('span', { class: 'tg hot' }, '🌶 picant') : null, r.cuisine ? h('span', { class: 'tg cui' }, r.cuisine) : null, r.level === 'Avansat' ? h('span', { class: 'tg lvl-a' }, 'avansat') : null, r.suggested && !r.cuisine ? h('span', { class: 'tg sug' }, 'sugestie') : null),
      listMode ? h('p', { class: 'muted rc-ing' }, r.ingredients.join(' · ')) : null,
      h('div', { class: 'rc-f' }, S.rating[r.n] ? h('span', { class: 'rc-rate' }, ic('star', 12), S.rating[r.n]) : h('span', {}), actions)));
}
function toggleFav(n) { if (S.fav[n]) delete S.fav[n]; else S.fav[n] = 1; save(); }
function toggleCart(n) { if (S.cart[n]) { delete S.cart[n]; toast('Scoasă din lista de cumpărături'); } else { S.cart[n] = BY_ID.get(n).servings || 1; toast('Adăugată în lista de cumpărături', { label: 'Deschide', fn: () => go('cumparaturi') }); } save(); updateBadges(); }

function pageRecipes() {
  applyHashFilters();
  const el = h('div', { class: 'page' }), res = h('div', {}), sum = h('div', { class: 'card sum-r', id: 'sumr' });
  let fltOpen = false, tabsEl = null;
  const total = () => DATA.filter(r => !excluded(r)).length;
  const drawSum = list => {
    const P = pillsOf(F), n = list.length, tot = total();
    sum.replaceChildren(
      h('div', { class: 'sum-top' }, h('b', { class: 'sum-n' }, n), h('span', { class: 'muted' }, ' din ' + tot + ' rețete' + (S.excl.length ? ' · ' + DATA.filter(excluded).length + ' ascunse (ingrediente excluse)' : '')), h('span', { class: 'sp' }),
        P.length ? h('button', { class: 'btn sm ghost', onclick: () => { const c = F.cat; resetF(); F.cat = c; rebuild(); draw(); } }, ic('x', 14), 'Resetează') : null),
      P.length ? h('div', { class: 'pills' }, P.map(p => h('button', { class: 'pill', title: 'Scoate filtrul', onclick: () => { p.clear(F); rebuild(); draw(); } }, p.label, ic('x', 12)))) : null,
      impact(impactOf(F, n, tot)));
    const b = $('.flt-btn .flt-n'); if (b) b.textContent = P.length || '';
    const fb = $('.flt-btn'); if (fb) fb.classList.toggle('act', !!P.length);
  };
  const draw = () => {
    const w = wordsOf(F), base = DATA.filter(r => matches(r, F, w)), cc = {};
    base.forEach(r => { cc[r.cat] = (cc[r.cat] || 0) + 1; });
    $$('.sec-tab', tabsEl || document).forEach(t => { const id = t.dataset.c, b = $('b', t), c = id ? (cc[id] || 0) : base.length; b.textContent = c; t.classList.toggle('zero', !c); });
    const list = filtered(); res.replaceChildren(); drawSum(list);
    if (!list.length) {
      const c = F.cat ? CAT_BY[F.cat] : null;
      res.append(h('div', { class: 'card empty' }, h('div', { style: { fontSize: '34px' } }, c && !pillsOf(F).length ? c.em : '🔎'), h('p', {}, pillsOf(F).length ? (c ? tf('Nicio rețetă nu se potrivește filtrelor în „{0}”. Scoate o pastilă de mai sus sau resetează.', c.l) : tr('Nicio rețetă nu se potrivește filtrelor. Scoate o pastilă de mai sus sau resetează.')) : tf('Încă nu ai rețete în „{0}”.', c ? c.l : '')),
        pillsOf(F).length ? h('button', { class: 'btn', onclick: () => { resetF(); rebuild(); draw(); } }, 'Resetează filtrele') : null)); return;
    }
    const grid = l => h('div', { class: S.view === 'list' ? 'rlist' : 'rgrid' }, l.map(r => rcard(r, S.view === 'list')));
    if (!F.cat && S.sort === 'n') { CATS.forEach(c => { const l = list.filter(r => r.cat === c.id); if (!l.length) return; res.append(h('section', { class: 'sec', id: 'sec-' + c.id }, h('div', { class: 'sec-h' }, h('span', { class: 'sec-em' }, c.em), h('div', { class: 'grow' }, h('h2', {}, c.l), h('p', {}, c.d)), h('span', { class: 'badge' }, l.length), h('button', { class: 'btn sm ghost', onclick: () => { F.cat = c.id; rebuild(); draw(); scrollTo(0, 0); } }, 'Doar secțiunea')), grid(l))); }); return; }
    res.append(grid(list));
  };
  const bar = h('div', {});
  const rebuild = () => {
    bar.replaceChildren();
    const re = () => { rebuild(); draw(); };
    const tog = (set, v) => set.has(v) ? set.delete(v) : set.add(v);
    const chip = (lab, on, fn, title) => h('button', { class: 'chip' + (on ? ' on' : ''), title, onclick: () => { fn(); re(); } }, lab);
    const cnt = (key, v) => DATA.filter(r => key(r, v) && !excluded(r)).length;
    const mchip = (set, v, lab, key) => chip(h('span', {}, lab || cap(v), h('small', { class: 'cn' }, cnt(key, v))), set.has(v), () => tog(set, v));
    const grp = (label, ...kids) => h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, label), ...kids);
    const stop = (label, kind, key, fmt) => {
      const st = STOPS[kind], idx = Math.max(0, st.indexOf(F[key])), out = h('b', { class: 'rg-v' }, fmt(st[idx]));
      return h('label', { class: 'rg' }, h('span', { class: 'cg-l' }, label), h('input', { type: 'range', min: 0, max: st.length - 1, step: 1, 'aria-label': label, value: idx, oninput: e => { F[key] = st[+e.target.value]; out.textContent = fmt(F[key]); draw(); } }), out);
    };
    const search = h('input', { class: 'in', type: 'search', id: 'rq', placeholder: 'Caută rețete sau ingrediente (ex: năut, ton, lămâie)…', value: F.q, 'aria-label': 'Caută', oninput: e => { F.q = e.target.value; draw(); } });
    const sort = h('select', { class: 'sel', 'aria-label': 'Sortare', onchange: e => { S.sort = e.target.value; save(); draw(); } }, [['n', 'După număr'], ['nume', 'Alfabetic'], ['timp', 'Cele mai rapide'], ['rating', 'Cele mai bine cotate'], ['recent', 'Gătite recent'], ['ingr', 'Cele mai puține ingrediente']].map(([v, l]) => h('option', { value: v, selected: S.sort === v }, l)));
    const view = h('div', { class: 'seg' }, h('button', { class: S.view !== 'list' ? 'on' : '', 'aria-label': 'Grilă', onclick: () => { S.view = 'grid'; save(); re(); } }, ic('grid', 15)), h('button', { class: S.view === 'list' ? 'on' : '', 'aria-label': 'Listă', onclick: () => { S.view = 'list'; save(); re(); } }, ic('list', 15)));
    tabsEl = h('div', { class: 'sec-tabs' }, h('button', { class: 'sec-tab' + (!F.cat ? ' on' : ''), onclick: () => { F.cat = ''; re(); } }, 'Toate', h('b', {}, 0)),
      CATS.map(c => h('button', { class: 'sec-tab' + (F.cat === c.id ? ' on' : ''), 'data-c': c.id, onclick: () => { F.cat = F.cat === c.id ? '' : c.id; re(); } }, c.em + ' ' + c.l, h('b', {}, 0))));
    bar.append(tabsEl);
    const fltBtn = h('button', { class: 'btn flt-btn', 'aria-expanded': String(fltOpen), onclick: e => { fltOpen = !fltOpen; $('#tools').classList.toggle('flt-open', fltOpen); e.currentTarget.setAttribute('aria-expanded', String(fltOpen)); } }, ic('list', 15), 'Filtre', h('b', { class: 'flt-n' }, ''));
    /* filtre rapide (presetări integrate + salvate de utilizator) */
    const nameIn = h('input', { class: 'in sm', type: 'text', maxlength: 28, placeholder: 'Nume filtru salvat…', 'aria-label': 'Nume filtru salvat' });
    const saveP = () => { const nm = nameIn.value.trim(), f = serF(F); if (!nm) { nameIn.focus(); return toast('Dă un nume filtrului ca să-l poți reutiliza'); } if (!Object.keys(f).length) return toast('Alege mai întâi cel puțin un filtru'); S.presets = (S.presets || []).filter(x => x.name !== nm).concat({ name: nm, f }); save(); toast('Filtru salvat: ' + nm); re(); };
    const usePreset = f0 => { const c = F.cat; resetF(); Object.assign(F, desF(f0)); F.cat = c; if (f0.pantry !== undefined && !Object.values(S.pantry).some(Boolean)) toast('Bifează ce ai în frigider ca să funcționeze', { label: 'Deschide', fn: () => go('frigider') }); re(); };
    const quick = h('div', { class: 'chip-grp pre' }, h('span', { class: 'cg-l' }, 'Filtre rapide'),
      PRESETS.map(p => h('button', { class: 'chip pre', title: p.why, onclick: () => usePreset(p.f) }, p.l)),
      (S.presets || []).map(p => h('span', { class: 'chip pre usr' }, h('button', { class: 'pre-b', title: 'Aplică filtrul tău salvat', onclick: () => usePreset(p.f) }, '★ ' + p.name), h('button', { class: 'pre-x', 'aria-label': 'Șterge filtrul ' + p.name, onclick: () => { S.presets = S.presets.filter(x => x !== p); save(); re(); } }, ic('x', 12)))),
      h('span', { class: 'pre-save' }, nameIn, h('button', { class: 'btn sm', onclick: saveP }, 'Salvează filtrul curent')));
    /* ingrediente: conține / fără */
    const dl = h('datalist', { id: 'ing-dl' }, ING_TOP.map(c => h('option', { value: tr(c) })));
    const ingBox = (kind, ph) => {
      const inp = h('input', { class: 'in sm', type: 'text', list: 'ing-dl', placeholder: ph, autocomplete: 'off', 'aria-label': ph });
      const add = () => { const v = inp.value.trim(); if (!v) return; if (!F[kind].includes(v)) F[kind].push(v); re(); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      inp.addEventListener('change', add);
      return h('span', { class: 'ing-in' }, inp, h('button', { class: 'btn sm', 'aria-label': 'Adaugă', onclick: add }, ic('plus', 14)));
    };
    const cuis = CUISINES.map(([k]) => k);
    const body = h('div', { class: 'flt-body' }, quick,
      grp('Dietă', Object.entries(DIETS).map(([k, l]) => mchip(F.diet, k, l, (r, v) => r.diet === v))),
      grp('Proteine', PROTS.filter(p => DATA.some(r => r.proteins.includes(p))).map(p => mchip(F.prot, p, null, (r, v) => r.proteins.includes(v)))),
      grp('Masă', MEALS.map(m => mchip(F.meal, m, null, (r, v) => r.meal === v)), chip('Fără foc', F.nocook, () => F.nocook = !F.nocook)),
      grp('Nivel', LEVELS.map(l => mchip(F.level, l, null, (r, v) => r.level === v)), h('span', { class: 'cg-l ml' }, 'Metodă'), METHODS_ALL.map(m => mchip(F.meth, m, null, (r, v) => r.methods.includes(v)))),
      grp('Restricții & gust', FLAGS_ALL.map(m => mchip(F.flag, m, null, (r, v) => r.flags.includes(v))), h('small', { class: 'muted fnote' }, 'Orientativ, după ingredientele listate; verifică etichetele produselor.')),
      h('details', { class: 'fdet', open: F.cuisine.size > 0 }, h('summary', {}, 'Bucătării din lume (' + cuis.length + ')', F.cuisine.size ? h('b', { class: 'flt-n' }, F.cuisine.size) : null), h('div', { class: 'chip-grp' }, cuis.map(k => mchip(F.cuisine, k, k, (r, v) => r.cuisine === v)))),
      h('div', { class: 'ing-grp' }, h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Conține'), ingBox('inc', 'ingredient, ex: pui, lămâie'), F.inc.length > 1 ? chip(F.incAny ? 'oricare dintre ele' : 'toate deodată', F.incAny, () => F.incAny = !F.incAny, 'Comută între „toate” și „oricare”') : null, F.inc.map(v => h('button', { class: 'pill', onclick: () => { F.inc = F.inc.filter(x => x !== v); re(); } }, v, ic('x', 12)))),
        h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Fără'), ingBox('exc', 'ingredient de evitat'), F.exc.map(v => h('button', { class: 'pill neg', onclick: () => { F.exc = F.exc.filter(x => x !== v); re(); } }, v, ic('x', 12)))), dl),
      h('div', { class: 'rg-grid' }, stop('Timp maxim', 'time', 'time', v => v ? '≤ ' + v + ' min' : 'orice'), stop('Ingrediente', 'ing', 'ingMax', v => v ? '≤ ' + v : 'oricâte'), stop('Porții minime', 'serv', 'servMin', v => v ? '≥ ' + v : 'oricâte'), stop('Nota ta minimă', 'rate', 'rateMin', v => v ? '≥ ' + v + ' ★' : 'oricare')),
      grp('Starea', chip('♥ Favorite', F.fav, () => F.fav = !F.fav), chip('Gătite', F.cooked === 'da', () => F.cooked = F.cooked === 'da' ? '' : 'da'), chip('Negătite', F.cooked === 'nu', () => F.cooked = F.cooked === 'nu' ? '' : 'nu'),
        chip('🧊 Am tot în frigider', F.pantry === '0', () => F.pantry = F.pantry === '0' ? '' : '0', 'Rețete pentru care ai toate ingredientele bifate în „Ce am în frigider”'), chip('🧊 Lipsesc ≤ 2', F.pantry === '2', () => F.pantry = F.pantry === '2' ? '' : '2'),
        h('span', { class: 'cg-l ml' }, 'Origine'), chip('Din Notion', F.src === 'notion', () => F.src = F.src === 'notion' ? '' : 'notion'), chip('Cu sursă și poza ei originală', F.src === 'src', () => F.src = F.src === 'src' ? '' : 'src'), chip('Compuse de Claude', F.src === 'sug', () => F.src = F.src === 'sug' ? '' : 'sug')));
    bar.append(h('div', { class: 'card tools-r' + (fltOpen ? ' flt-open' : ''), id: 'tools' }, h('div', { class: 'row grow' }, h('div', { class: 'srch' }, ic('search', 16), search), sort, view, fltBtn), body));
    bar.append(sum);
  };
  rebuild(); el.append(bar, res); draw();
  return { title: 'Rețete', sub: 'Caută, filtrează și sortează cele ' + DATA.length + ' rețete', el };
}

/* ---------- Detaliu ---------- */
const checkedIng = {};   // sesiune
function similar(r) {
  const a = new Set(r.ings.filter(i => !i.optional).map(i => i.canon));
  return DATA.filter(o => o.n !== r.n && !excluded(o)).map(o => { const b = new Set(o.ings.filter(i => !i.optional).map(i => i.canon)); let c = 0; a.forEach(x => b.has(x) && c++); return [o, c / (a.size + b.size - c || 1)]; }).sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0]);
}
function logCook(r, date, note) { S.log.push({ id: r.n, date: date || todayStr(), note: note || '' }); save(); }
function pageDetail(arg) {
  const r = BY_ID.get(+arg); if (!r) return { title: 'Rețetă negăsită', sub: '', el: h('div', { class: 'page' }, h('div', { class: 'card empty' }, 'Rețeta nu există.', h('p', {}, link('retete', 'Înapoi la rețete')))) };
  const qsv = /[?&]sv=(\d+)/.exec(location.hash); let servings = qsv ? Math.max(1, Math.min(24, +qsv[1])) : S.cart[r.n] || r.servings || 1; const f0 = () => servings / (r.servings || 1);
  const el = h('div', { class: 'page detail' });
  const ingBox = h('div', {}), stepBox = h('div', {});
  const drawIng = () => {
    ingBox.replaceChildren(h('ul', { class: 'ing-list' }, r.ings.map((i, k) => { const key = r.n + ':' + k; return h('li', { class: checkedIng[key] ? 'done' : '' }, h('label', {}, h('input', { class: 'ck', type: 'checkbox', checked: !!checkedIng[key], onchange: e => { checkedIng[key] = e.target.checked; e.target.closest('li').classList.toggle('done', e.target.checked); } }), h('span', {}, fmtIng(i, f0()), i.optional && i.qty == null ? h('small', { class: 'muted' }, ' · după gust') : null))); })));
  };
  const drawSteps = () => {
    stepBox.replaceChildren(h('ol', { class: 'steps' }, r.steps.map((s, k) => { const key = r.n + ':s' + k, m = stepsMinutes(s);
      return h('li', { class: checkedIng[key] ? 'done' : '' }, h('label', {}, h('input', { class: 'ck', type: 'checkbox', checked: !!checkedIng[key], onchange: e => { checkedIng[key] = e.target.checked; e.target.closest('li').classList.toggle('done', e.target.checked); } }), h('span', {}, s)), m ? h('button', { class: 'btn sm', onclick: () => startTimer(m, r.title + ' · pasul ' + (k + 1)) }, ic('timer', 14), m + ' min') : null); })));
  };
  const rateBox = h('span', {}), favBtn = h('button', { class: 'btn' + (S.fav[r.n] ? ' on' : ''), onclick: () => { toggleFav(r.n); favBtn.classList.toggle('on', !!S.fav[r.n]); } }, ic('heart'), 'Favorită');
  const drawRate = () => rateBox.replaceChildren(stars(S.rating[r.n] || 0, v => { if (v) S.rating[r.n] = v; else delete S.rating[r.n]; save(); drawRate(); }, 22));
  const cookedInfo = h('span', { class: 'muted' }), histBox = h('div', {});
  const drawHist = () => {
    const mine = S.log.filter(l => l.id === r.n).sort((a, b) => b.date.localeCompare(a.date));
    cookedInfo.textContent = cookCount(r) ? 'Gătită de ' + cookCount(r) + (cookCount(r) === 1 ? ' dată' : ' ori') + (lastCooked(r) ? ' · ultima: ' + fmtLong(lastCooked(r)) : r.cooked ? ' · marcată în Notion ca „Deja gătite”' : '') : 'Încă negătită';
    histBox.replaceChildren(mine.length ? h('ul', { class: 'hist' }, mine.map(l => h('li', {}, h('b', {}, fmtLong(l.date)), l.note ? ' — ' + l.note : '', h('button', { class: 'ib sm', 'aria-label': 'Șterge', onclick: () => { S.log.splice(S.log.indexOf(l), 1); save(); drawHist(); } }, ic('x', 13))))) : null);
  };
  const svLab = h('b', { class: 'sv-n' }), svTxt = h('span', { class: 'muted' });
  const upd = () => { svLab.textContent = servings; svTxt.textContent = servings === 1 ? ' porție' : ' porții'; drawIng(); };
  const stepper = h('div', { class: 'stepper' }, h('button', { class: 'ib', 'aria-label': 'Mai puține porții', onclick: () => { servings = Math.max(1, servings - 1); upd(); } }, ic('minus')), svLab, svTxt, h('button', { class: 'ib', 'aria-label': 'Mai multe porții', onclick: () => { servings = Math.min(24, servings + 1); upd(); } }, ic('plus')));
  const ix = DATA.indexOf(r), nav = [DATA[ix - 1], DATA[ix + 1]];
  const note = h('textarea', { class: 'ta', rows: 3, placeholder: 'Notițe personale: ce ai schimbat, cât ți-a plăcut, cu ce ai servit…', oninput: e => { if (e.target.value) S.notes[r.n] = e.target.value; else delete S.notes[r.n]; save(); } }); note.value = S.notes[r.n] || '';

  el.append(h('div', { class: 'row nav-r' }, h('a', { class: 'btn sm ghost', href: '#/retete' }, ic('left', 14), 'Toate rețetele'), h('span', { class: 'sp' }),
    nav[0] ? h('a', { class: 'btn sm ghost', href: '#/reteta/' + nav[0].n, title: nav[0].title }, ic('left', 14), pad(nav[0].n)) : null, nav[1] ? h('a', { class: 'btn sm ghost', href: '#/reteta/' + nav[1].n, title: nav[1].title }, pad(nav[1].n), ic('right', 14)) : null));
  el.append(h('div', { class: 'card det-hero' }, thumb(r, 'big'), h('div', { class: 'dh-b' }, h('div', { class: 'eyebrow' }, 'Rețeta ' + pad(r.n) + ' · ' + (CAT_BY[r.cat] ? CAT_BY[r.cat].l : cap(r.meal))), h('h2', {}, r.title),
    h('div', { class: 'chips-r' }, r.time ? h('span', { class: 'badge', style: { '--c': 'var(--info)' } }, ic('clock', 12), r.time) : null, h('span', { class: 'badge', style: { '--c': 'var(--good)' } }, DIETS[r.diet]), r.proteins.map(p => h('span', { class: 'badge' }, p)), r.nocook ? h('span', { class: 'badge' }, 'fără foc') : null, r.cuisine ? h('span', { class: 'badge', style: { '--c': 'var(--violet)' } }, '🌍 ' + r.cuisine) : null, r.level ? h('span', { class: 'badge', style: { '--c': r.level === 'Avansat' ? 'var(--bad, #c8000a)' : r.level === 'Mediu' ? 'var(--warn, #b7791f)' : 'var(--good)' } }, 'Nivel: ' + r.level) : null, r.kind ? h('span', { class: 'badge', style: { '--c': 'var(--violet)' } }, r.kind) : null),
    r.level && r.cuisine ? impact(tf('nivelul {0}: {1}', r.level.toLowerCase(), LEVEL_HINT[r.level])) : null,
    h('div', { class: 'row' }, rateBox, cookedInfo), histBox,
    h('div', { class: 'row act-r' }, h('button', { class: 'btn pri', onclick: () => openCook(r, servings) }, ic('play'), 'Mod gătit'),
      h('button', { class: 'btn', onclick: () => { logCook(r); drawHist(); toast('Notat în jurnal: ' + r.title); } }, ic('check'), 'Am gătit-o azi'), favBtn,
      h('button', { class: 'btn', onclick: () => { S.cart[r.n] = servings; save(); updateBadges(); toast('Adăugată în lista de cumpărături', { label: 'Deschide', fn: () => go('cumparaturi') }); } }, ic('cart'), 'La cumpărături'),
      h('button', { class: 'btn', onclick: () => addToPlanPrompt(r) }, ic('cal'), 'În plan'),
      h('button', { class: 'btn', onclick: () => shareText(r.title, recipeText(r, servings)) }, ic('share'), 'Trimite'),
      h('button', { class: 'btn', onclick: () => window.print() }, ic('print'), 'Tipărește'),
      r.notion ? h('a', { class: 'btn', href: r.notion, target: '_blank', rel: 'noopener' }, ic('ext'), 'Notion') : null))));
  const g = h('div', { class: 'grid mt' });
  g.append(h('div', { class: 'card c5' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Ingrediente'), h('p', {}, 'Bifează ce ai deja')), h('span', { class: 'sp' }), h('button', { class: 'btn sm', onclick: async () => toast((await copyText(r.ings.map(i => '• ' + fmtIng(i, f0())).join('\n'))) ? 'Ingrediente copiate' : 'Nu am putut copia') }, ic('copy', 14), 'Copiază')), stepper, ingBox),
    h('div', { class: 'card c7' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Preparare'), h('p', {}, r.steps.length + (r.steps.length === 1 ? ' pas' : ' pași') + (r.minutes ? ' · aprox. ' + r.minutes + ' min' : '')))), stepBox));
  if (r.photo) {
    const ph = r.photo;
    g.append(h('div', { class: 'card c12 photo-fig' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Așa arată preparatul'), h('p', {}, 'Fotografie reală, cu autor și licență'))),
      h('img', { src: r.img, alt: r.title, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' }),
      h('p', { class: 'muted fig-c' }, 'Wikimedia Commons', ': ', h('a', { class: 'notr', href: ph.page, target: '_blank', rel: 'noopener' }, ph.file), ph.author ? [' · ', 'autor', ': ', h('span', { class: 'notr' }, ph.author)] : '', ' · ', 'licență', ' ', ph.licenseUrl ? h('a', { class: 'notr', href: ph.licenseUrl, target: '_blank', rel: 'noopener' }, ph.license) : h('span', { class: 'notr' }, ph.license), ' · ', h('a', { href: 'https://www.wikidata.org/wiki/' + ph.item, target: '_blank', rel: 'noopener' }, 'despre preparat')),
      h('p', { class: 'muted fig-c' }, 'Arată preparatul în varianta lui clasică; garnitura sau porționarea pot diferi de rețeta de aici.'),
      impact('ai un reper vizual pentru cum trebuie să arate farfuria, deci știi când ți-a ieșit rețeta și când mai trebuie ajustat ceva.'),
      h('button', { class: 'btn sm ghost', onclick: async () => { if (await ask('Ascunzi rețeta? Dacă fotografia nu arată preparatul, o poți readuce oricând din Setări.', 'Ascunde')) { S.hideR[r.n] = true; save(); toast('Rețeta a fost ascunsă'); go('retete'); } } }, 'Fotografia nu arată preparatul? Ascunde rețeta')));
  }
  if (r.source) {
    const s = r.source, host = u => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    g.append(h('div', { class: 'card c12 photo-fig src-fig' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Sursa rețetei și a fotografiei'), h('p', {}, 'Poza originală, de pe pagina rețetei'))),
      h('img', { src: r.img.replace(/\/large$/, ''), alt: r.title, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' }),
      h('p', { class: 'muted fig-c' }, h('a', { class: 'notr', href: s.page, target: '_blank', rel: 'noopener' }, s.site), s.orig ? [' · ', 'publicată inițial pe', ' ', h('a', { class: 'notr', href: s.orig, target: '_blank', rel: 'noopener' }, host(s.orig))] : '', s.author ? [' · ', 'autor', ': ', h('span', { class: 'notr' }, s.author)] : '', ' · ', 'licență', ': ', h('a', { href: s.licenseUrl, target: '_blank', rel: 'noopener' }, s.license)),
      h('p', { class: 'muted fig-c' }, 'Ingredientele și cantitățile vin din sursă; pașii sunt rescriși pe scurt.', s.est ? [' ', 'Sursa nu dă timpul și porțiile, deci aici sunt estimate.'] : ''),
      impact('poza și rețeta vin de pe aceeași pagină, deci știi cum trebuie să arate farfuria dacă urmezi pașii de aici.'),
      h('button', { class: 'btn sm ghost', onclick: async () => { if (await ask('Ascunzi rețeta? Dacă fotografia nu arată preparatul, o poți readuce oricând din Setări.', 'Ascunde')) { S.hideR[r.n] = true; save(); toast('Rețeta a fost ascunsă'); go('retete'); } } }, 'Fotografia nu arată preparatul? Ascunde rețeta')));
  }
  if (r.pack || r.kind) g.append(h('div', { class: 'card c12 pack' }, h('div', { class: 'card-h' }, h('h3', {}, ic('info', 16), ' Pentru pachetul de lucru')), h('p', {}, r.pack || 'Păstrează preparatul într-o caserolă închisă ermetic, la frigider. Transportă alimentele perisabile la rece și evită să le lași la temperatura camerei mai mult de 2 ore. Pentru mâncarea caldă, răcește rapid înainte de refrigerare și reîncălzește corespunzător.'), r.benefit ? h('p', {}, h('b', {}, 'Avantaje: '), r.benefit) : null));
  if (r.costs) {
    const c = r.costs; g.append(h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Costuri pentru ' + c.portions + ' porții'), h('p', {}, 'Cost brut = toate ingredientele; cost personal = fără ce ai primit gratuit'))),
      h('div', { class: 'tbl-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Ingredient'), h('th', { class: 'num' }, 'Cost brut'), h('th', { class: 'num' }, 'Cost personal'))),
        h('tbody', {}, c.rows.map(x => h('tr', {}, h('td', {}, x[0]), h('td', { class: 'num' }, x[1] + ' lei'), h('td', { class: 'num' }, x[2] + ' lei'))), h('tr', { class: 'tot' }, h('td', {}, h('b', {}, 'Total')), h('td', { class: 'num' }, h('b', {}, c.totalGross + ' lei')), h('td', { class: 'num' }, h('b', {}, c.totalPersonal + ' lei'))),
          h('tr', {}, h('td', {}, 'Pe porție'), h('td', { class: 'num' }, c.perPortionGross + ' lei'), h('td', { class: 'num' }, c.perPortionPersonal + ' lei'))))))); }
  g.append(h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('h3', {}, 'Notițele mele')), note));
  g.append(h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Rețete asemănătoare'), h('p', {}, 'După ingredientele comune'))), h('div', { class: 'mini-list' }, similar(r).map(miniCard))));
  if (r.suggested) g.append(h('div', { class: 'card c12 src' }, 'Rețetă compusă de Claude după varianta clasică a preparatului, nu copiată de pe o pagină anume și nu provine din Notion. Cantitățile sunt orientative: ajustează după gust.'));
  if (r.imgSource) g.append(h('div', { class: 'card c12 src' }, tf('Fotografia vine de pe site-ul {0} și nu a fost făcută pentru această rețetă; ia-o ca reper vizual.', r.imgSource)));
  el.append(g); drawSteps(); drawRate(); drawHist(); upd();
  return { title: pad(r.n) + ' · ' + r.title, sub: (r.time || '') + (r.time ? ' · ' : '') + DIETS[r.diet], el };
}
function recipeText(r, sv) {
  const f = sv / (r.servings || 1);
  return tr(r.title) + (r.time ? ' (' + tr(r.time) + ', ' + sv + ' ' + tr(sv === 1 ? 'porție' : 'porții') + ')' : '') + '\n\n' + tr('Ingrediente') + ':\n' + r.ings.map(i => '• ' + tr(fmtIng(i, f))).join('\n') + '\n\n' + tr('Preparare') + ':\n' + r.steps.map((s, k) => (r.steps.length > 1 ? (k + 1) + '. ' : '') + tr(s)).join('\n') + (r.notion || r.source ? '\n\n' + (r.notion || r.source.orig || r.source.page) : '');
}
