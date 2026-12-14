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
    kpi('Rețete', total, META.notion_count + ' din Notion + ' + META.sug_count + ' sugestii'), kpi('Gătite', cooked + '/' + total, h('div', { class: 'pbar g grow' }, h('i', { style: { width: (cooked / total * 100) + '%' } }))),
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

  // plan de azi
  const wk = ymd(mondayOf(new Date())), di = (new Date().getDay() + 6) % 7, day = (S.plan[wk] || {})[di] || {};
  const g = h('div', { class: 'grid mt' });
  const planCard = h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Planul de azi'), h('p', {}, fmtLong(todayStr()))), h('span', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/saptamana' }, 'Planificator')),
    SLOTS.map(([k, lab, em]) => { const r = BY_ID.get(day[k]); return h('div', { class: 'ti-row' }, h('span', { class: 'sl-em' }, em), h('b', {}, lab), r ? link('reteta/' + r.n, r.title) : h('span', { class: 'muted' }, '— nepus în plan'), h('span', { class: 'sp' }), r ? h('small', { class: 'muted' }, r.minutes ? r.minutes + ' min' : '') : null); }));
  const quick = DATA.filter(r => r.minutes && r.minutes <= 10 && !excluded(r)).sort((a, b) => a.minutes - b.minutes || a.n - b.n).slice(0, 6);
  const quickCard = h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Rapide, sub 10 minute'), h('p', {}, 'Când nu ai timp')), h('span', { class: 'sp' }), h('a', { class: 'btn sm', href: '#/retete?t=10' }, 'Vezi toate')), h('div', { class: 'mini-list' }, quick.map(miniCard)));
  g.append(planCard, quickCard);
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
  return { title: 'Acasă', sub: DATA.length + ' rețete · ' + fmtLong(todayStr()), el };
}

/* ---------- Rețete ---------- */
const F = { src: '', cat: '', q: '', diet: '', prot: new Set(), time: 0, meal: '', nocook: false, fav: false, cooked: '', cuisine: '', level: '' };
function applyHashFilters() {
  const q = location.hash.split('?')[1]; if (!q) return;
  const p = new URLSearchParams(q); if (p.get('t')) F.time = +p.get('t'); if (p.get('f')) F.fav = true; if (p.get('q')) F.q = p.get('q'); if (p.has('s')) F.cat = p.get('s'); if (p.get('c')) F.cuisine = p.get('c'); if (p.get('l')) F.level = p.get('l');
  history.replaceState(null, '', '#/retete');
}
function filtered() {
  const q = fold(F.q.trim()), words = q.split(/\s+/).filter(Boolean);
  let list = DATA.filter(r => {
    if (excluded(r)) return false;
    if (F.cat && r.cat !== F.cat) return false;
    if (F.src === 'sug' && !r.suggested) return false;
    if (F.src === 'notion' && r.suggested) return false;
    if (F.diet && r.diet !== F.diet) return false;
    if (F.prot.size && !r.proteins.some(p => F.prot.has(p))) return false;
    if (F.time && !(r.minutes && r.minutes <= F.time)) return false;
    if (F.meal && r.meal !== F.meal) return false;
    if (F.nocook && !r.nocook) return false;
    if (F.fav && !S.fav[r.n]) return false;
    if (F.cooked === 'da' && !isCooked(r)) return false;
    if (F.cooked === 'nu' && isCooked(r)) return false;
    if (F.cuisine && r.cuisine !== F.cuisine) return false;
    if (F.level && r.level !== F.level) return false;
    if (words.length) { const hay = fold(r.title + ' ' + r.ingredients.join(' ') + ' ' + (S.notes[r.n] || '') + ' ' + (r.cuisine || '') + ' ' + r.n); if (!words.every(w => hay.includes(w))) return false; }
    return true;
  });
  const s = S.sort;
  const cmp = { n: (a, b) => a.n - b.n, nume: (a, b) => a.title.localeCompare(b.title, 'ro'), timp: (a, b) => (a.minutes || 999) - (b.minutes || 999) || a.n - b.n,
    rating: (a, b) => (S.rating[b.n] || 0) - (S.rating[a.n] || 0) || a.n - b.n, recent: (a, b) => (lastCooked(b) || '').localeCompare(lastCooked(a) || '') || a.n - b.n,
    ingr: (a, b) => a.ings.length - b.ings.length || a.n - b.n }[s] || ((a, b) => a.n - b.n);
  return list.sort(cmp);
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
      h('div', { class: 'rc-tags' }, h('span', { class: 'tg d-' + r.diet.replace('ș', 's') }, DIETS[r.diet]), r.proteins.slice(0, 2).map(p => h('span', { class: 'tg' }, p)), r.nocook ? h('span', { class: 'tg' }, 'fără foc') : null, r.cuisine ? h('span', { class: 'tg cui' }, r.cuisine) : null, r.level === 'Avansat' ? h('span', { class: 'tg lvl-a' }, 'avansat') : null, r.suggested && !r.cuisine ? h('span', { class: 'tg sug' }, 'sugestie') : null),
      listMode ? h('p', { class: 'muted rc-ing' }, r.ingredients.join(' · ')) : null,
      h('div', { class: 'rc-f' }, S.rating[r.n] ? h('span', { class: 'rc-rate' }, ic('star', 12), S.rating[r.n]) : h('span', {}), actions)));
}
function toggleFav(n) { if (S.fav[n]) delete S.fav[n]; else S.fav[n] = 1; save(); }
function toggleCart(n) { if (S.cart[n]) { delete S.cart[n]; toast('Scoasă din lista de cumpărături'); } else { S.cart[n] = BY_ID.get(n).servings || 1; toast('Adăugată în lista de cumpărături', { label: 'Deschide', fn: () => go('cumparaturi') }); } save(); updateBadges(); }

function pageRecipes() {
  applyHashFilters();
  const el = h('div', { class: 'page' }), res = h('div', {}), cnt = h('span', { class: 'muted' });
  const draw = () => {
    const list = filtered(); res.replaceChildren(); cnt.textContent = list.length + ' din ' + DATA.length + ' rețete' + (S.excl.length ? ' · ' + DATA.filter(excluded).length + ' ascunse (ingrediente excluse)' : '');
    if (!list.length && !F.cat) { res.append(h('div', { class: 'card empty' }, h('div', { style: { fontSize: '34px' } }, '🔎'), h('p', {}, 'Nicio rețetă nu se potrivește filtrelor.'), h('button', { class: 'btn', onclick: () => { resetF(); rebuild(); } }, 'Resetează filtrele'))); return; }
    const grid = l => h('div', { class: S.view === 'list' ? 'rlist' : 'rgrid' }, l.map(r => rcard(r, S.view === 'list')));
    if (F.cat && !list.length) { const c = CAT_BY[F.cat]; res.append(h('div', { class: 'card empty' }, h('div', { style: { fontSize: '34px' } }, c.em), h('p', {}, 'Încă nu ai rețete în „' + c.l + '”. Adaugă-le în Notion și cere o reîmprospătare a site-ului.'))); return; }
    if (!F.cat && S.sort === 'n') { CATS.forEach(c => { const l = list.filter(r => r.cat === c.id); if (!l.length) return; res.append(h('section', { class: 'sec', id: 'sec-' + c.id }, h('div', { class: 'sec-h' }, h('span', { class: 'sec-em' }, c.em), h('div', { class: 'grow' }, h('h2', {}, c.l), h('p', {}, c.d)), h('span', { class: 'badge' }, l.length), h('button', { class: 'btn sm ghost', onclick: () => { F.cat = c.id; rebuild(); draw(); scrollTo(0, 0); } }, 'Doar secțiunea')), grid(l))); }); return; }
    res.append(grid(list));
  };
  let fltOpen = false;
  const nAct = () => (F.diet ? 1 : 0) + F.prot.size + (F.time ? 1 : 0) + (F.meal ? 1 : 0) + (F.nocook ? 1 : 0) + (F.fav ? 1 : 0) + (F.cooked ? 1 : 0) + (F.cuisine ? 1 : 0) + (F.level ? 1 : 0) + (F.src ? 1 : 0);
  const resetF = () => { Object.assign(F, { src: '', cat: '', q: '', diet: '', time: 0, meal: '', nocook: false, fav: false, cooked: '', cuisine: '', level: '' }); F.prot = new Set(); };
  const bar = h('div', {});
  const rebuild = () => {
    bar.replaceChildren();
    const chip = (lab, on, fn, extra) => h('button', { class: 'chip' + (on ? ' on' : ''), onclick: () => { fn(); rebuild(); draw(); } }, lab, extra);
    const search = h('input', { class: 'in', type: 'search', id: 'rq', placeholder: 'Caută rețete sau ingrediente (ex: năut, ton, lămâie)…', value: F.q, 'aria-label': 'Caută', oninput: e => { F.q = e.target.value; draw(); } });
    const sort = h('select', { class: 'sel', 'aria-label': 'Sortare', onchange: e => { S.sort = e.target.value; save(); draw(); } }, [['n', 'După număr'], ['nume', 'Alfabetic'], ['timp', 'Cele mai rapide'], ['rating', 'Cele mai bine cotate'], ['recent', 'Gătite recent'], ['ingr', 'Cele mai puține ingrediente']].map(([v, l]) => h('option', { value: v, selected: S.sort === v }, l)));
    const view = h('div', { class: 'seg' }, h('button', { class: S.view !== 'list' ? 'on' : '', 'aria-label': 'Grilă', onclick: () => { S.view = 'grid'; save(); rebuild(); draw(); } }, ic('grid', 15)), h('button', { class: S.view === 'list' ? 'on' : '', 'aria-label': 'Listă', onclick: () => { S.view = 'list'; save(); rebuild(); draw(); } }, ic('list', 15)));
    const cnum = id => DATA.filter(r => r.cat === id && !excluded(r)).length;
    bar.append(h('div', { class: 'sec-tabs' }, h('button', { class: 'sec-tab' + (!F.cat ? ' on' : ''), onclick: () => { F.cat = ''; rebuild(); draw(); } }, 'Toate', h('b', {}, DATA.filter(r => !excluded(r)).length)),
      CATS.map(c => h('button', { class: 'sec-tab' + (F.cat === c.id ? ' on' : '') + (cnum(c.id) ? '' : ' zero'), onclick: () => { F.cat = F.cat === c.id ? '' : c.id; rebuild(); draw(); } }, c.em + ' ' + c.l, h('b', {}, cnum(c.id))))));
    const fltBtn = h('button', { class: 'btn flt-btn' + (nAct() ? ' act' : ''), 'aria-expanded': String(fltOpen), onclick: e => { fltOpen = !fltOpen; $('#tools').classList.toggle('flt-open', fltOpen); e.currentTarget.setAttribute('aria-expanded', String(fltOpen)); } }, 'Filtre', h('b', { class: 'flt-n' }, nAct() || ''));
    bar.append(h('div', { class: 'card tools-r' + (fltOpen ? ' flt-open' : ''), id: 'tools' }, h('div', { class: 'row grow' }, h('div', { class: 'srch' }, ic('search', 16), search), sort, view, fltBtn),
      h('div', { class: 'flt-body' },
      h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Dietă'), Object.entries(DIETS).map(([k, l]) => chip(l, F.diet === k, () => F.diet = F.diet === k ? '' : k))),
      h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Proteine'), PROTS.filter(p => DATA.some(r => r.proteins.includes(p))).map(p => chip(p, F.prot.has(p), () => F.prot.has(p) ? F.prot.delete(p) : F.prot.add(p)))),
      h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Timp'), [[5, '≤ 5 min'], [10, '≤ 10 min'], [15, '≤ 15 min'], [20, '≤ 20 min']].map(([m, l]) => chip(l, F.time === m, () => F.time = F.time === m ? 0 : m)),
        h('span', { class: 'cg-l ml' }, 'Masă'), ['mic dejun', 'prânz / cină', 'desert'].map(m => chip(cap(m), F.meal === m, () => F.meal = F.meal === m ? '' : m)), chip('Fără foc', F.nocook, () => F.nocook = !F.nocook)),
      h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Nivel'), LEVELS.map(l => chip(l, F.level === l, () => F.level = F.level === l ? '' : l)),
        CUISINES.length ? h('span', { class: 'cg-l ml' }, 'Bucătărie') : null,
        CUISINES.length ? h('select', { class: 'sel inl', 'aria-label': 'Bucătărie', onchange: e => { F.cuisine = e.target.value; rebuild(); draw(); } }, h('option', { value: '' }, 'Toate bucătăriile'), CUISINES.map(([k, v]) => h('option', { value: k, selected: F.cuisine === k }, k + ' (' + v + ')'))) : null),
      h('div', { class: 'chip-grp' }, h('span', { class: 'cg-l' }, 'Starea'), chip('♥ Favorite', F.fav, () => F.fav = !F.fav), chip('Gătite', F.cooked === 'da', () => F.cooked = F.cooked === 'da' ? '' : 'da'), chip('Negătite', F.cooked === 'nu', () => F.cooked = F.cooked === 'nu' ? '' : 'nu'), h('span', { class: 'cg-l ml' }, 'Origine'), chip('Din Notion', F.src === 'notion', () => F.src = F.src === 'notion' ? '' : 'notion'), chip('Sugestii noi', F.src === 'sug', () => F.src = F.src === 'sug' ? '' : 'sug'))),
      h('div', { class: 'chip-grp foot' }, cnt, h('span', { class: 'sp' }), h('button', { class: 'btn sm ghost', onclick: () => { resetF(); rebuild(); draw(); } }, 'Resetează'))));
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
  let servings = S.cart[r.n] || r.servings || 1; const f0 = () => servings / (r.servings || 1);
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
  const nav = [BY_ID.get(r.n - 1), BY_ID.get(r.n + 1)];
  const note = h('textarea', { class: 'ta', rows: 3, placeholder: 'Notițe personale: ce ai schimbat, cât ți-a plăcut, cu ce ai servit…', oninput: e => { if (e.target.value) S.notes[r.n] = e.target.value; else delete S.notes[r.n]; save(); } }); note.value = S.notes[r.n] || '';

  el.append(h('div', { class: 'row nav-r' }, h('a', { class: 'btn sm ghost', href: '#/retete' }, ic('left', 14), 'Toate rețetele'), h('span', { class: 'sp' }),
    nav[0] ? h('a', { class: 'btn sm ghost', href: '#/reteta/' + nav[0].n, title: nav[0].title }, ic('left', 14), pad(nav[0].n)) : null, nav[1] ? h('a', { class: 'btn sm ghost', href: '#/reteta/' + nav[1].n, title: nav[1].title }, pad(nav[1].n), ic('right', 14)) : null));
  el.append(h('div', { class: 'card det-hero' }, thumb(r, 'big'), h('div', { class: 'dh-b' }, h('div', { class: 'eyebrow' }, 'Rețeta ' + pad(r.n) + ' · ' + (CAT_BY[r.cat] ? CAT_BY[r.cat].l : cap(r.meal))), h('h2', {}, r.title),
    h('div', { class: 'chips-r' }, r.time ? h('span', { class: 'badge', style: { '--c': 'var(--info)' } }, ic('clock', 12), r.time) : null, h('span', { class: 'badge', style: { '--c': 'var(--good)' } }, DIETS[r.diet]), r.proteins.map(p => h('span', { class: 'badge' }, p)), r.nocook ? h('span', { class: 'badge' }, 'fără foc') : null, r.cuisine ? h('span', { class: 'badge', style: { '--c': 'var(--violet)' } }, '🌍 ' + r.cuisine) : null, r.level ? h('span', { class: 'badge', style: { '--c': r.level === 'Avansat' ? 'var(--bad, #c8000a)' : r.level === 'Mediu' ? 'var(--warn, #b7791f)' : 'var(--good)' } }, 'Nivel: ' + r.level) : null, r.kind ? h('span', { class: 'badge', style: { '--c': 'var(--violet)' } }, r.kind) : null),
    r.level && r.cuisine ? impact('nivelul ' + r.level.toLowerCase() + ': ' + LEVEL_HINT[r.level]) : null,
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
  if (r.pack || r.kind) g.append(h('div', { class: 'card c12 pack' }, h('div', { class: 'card-h' }, h('h3', {}, ic('info', 16), ' Pentru pachetul de lucru')), h('p', {}, r.pack || 'Păstrează preparatul într-o caserolă închisă ermetic, la frigider. Transportă alimentele perisabile la rece și evită să le lași la temperatura camerei mai mult de 2 ore. Pentru mâncarea caldă, răcește rapid înainte de refrigerare și reîncălzește corespunzător.'), r.benefit ? h('p', {}, h('b', {}, 'Avantaje: '), r.benefit) : null));
  if (r.costs) {
    const c = r.costs; g.append(h('div', { class: 'card c12' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Costuri pentru ' + c.portions + ' porții'), h('p', {}, 'Cost brut = toate ingredientele; cost personal = fără ce ai primit gratuit'))),
      h('div', { class: 'tbl-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Ingredient'), h('th', { class: 'num' }, 'Cost brut'), h('th', { class: 'num' }, 'Cost personal'))),
        h('tbody', {}, c.rows.map(x => h('tr', {}, h('td', {}, x[0]), h('td', { class: 'num' }, x[1] + ' lei'), h('td', { class: 'num' }, x[2] + ' lei'))), h('tr', { class: 'tot' }, h('td', {}, h('b', {}, 'Total')), h('td', { class: 'num' }, h('b', {}, c.totalGross + ' lei')), h('td', { class: 'num' }, h('b', {}, c.totalPersonal + ' lei'))),
          h('tr', {}, h('td', {}, 'Pe porție'), h('td', { class: 'num' }, c.perPortionGross + ' lei'), h('td', { class: 'num' }, c.perPortionPersonal + ' lei'))))))); }
  g.append(h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('h3', {}, 'Notițele mele')), note));
  g.append(h('div', { class: 'card c6' }, h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, 'Rețete asemănătoare'), h('p', {}, 'După ingredientele comune'))), h('div', { class: 'mini-list' }, similar(r).map(miniCard))));
  if (r.suggested) g.append(h('div', { class: 'card c12 src' }, 'Rețetă sugerată de Claude pe baza stilului rețetelor tale (porții mici, ingrediente simple). Nu provine din Notion și nu are fotografie. Cantitățile sunt orientative: ajustează după gust.'));
  if (r.source) g.append(h('div', { class: 'card c12 src' }, 'Sursă rețetă: ', h('a', { href: r.source.url, target: '_blank', rel: 'noopener' }, r.source.title)));
  if (r.imgSource) g.append(h('div', { class: 'card c12 src' }, 'Fotografie ilustrativă a preparatului. Sursa: ' + r.imgSource + '.'));
  el.append(g); drawSteps(); drawRate(); drawHist(); upd();
  return { title: pad(r.n) + ' · ' + r.title, sub: (r.time || '') + (r.time ? ' · ' : '') + DIETS[r.diet], el };
}
function recipeText(r, sv) {
  const f = sv / (r.servings || 1);
  return r.title + (r.time ? ' (' + r.time + ', ' + sv + (sv === 1 ? ' porție' : ' porții') + ')' : '') + '\n\nIngrediente:\n' + r.ings.map(i => '• ' + fmtIng(i, f)).join('\n') + '\n\nPreparare:\n' + r.steps.map((s, k) => (r.steps.length > 1 ? (k + 1) + '. ' : '') + s).join('\n') + '\n\n' + r.notion;
}
