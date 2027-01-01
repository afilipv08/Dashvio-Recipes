'use strict';
/* ================= Pornire: router · meniu · paletă · mod gătit · cronometre ================= */
const ROUTES = [
  ['', 'cal', 'Meal planner', pagePlan], ['cumparaturi', 'cart', 'Cumpărături', pageCart],
  ['descopera', 'home', 'Descoperă', pageHome], ['retete', 'book', 'Rețete', pageRecipes], ['frigider', 'fridge', 'Ce am în frigider', pagePantry],
  ['jurnal', 'log', 'Jurnal', pageJournal], ['statistici', 'chart', 'Statistici', pageStats], ['setari', 'cog', 'Setări', pageSettings]
];
const NAV_GROUPS = { '': 'PLANIFICARE', descopera: 'REȚETE', jurnal: 'URMĂRIRE' };
function parseRoute() { const p = location.hash.replace(/^#\/?/, '').split('?')[0].split('/'); return { name: p[0] || '', arg: p[1] }; }
let timerTick = null;

function updateBadges() {
  const c = Object.keys(S.cart).length + S.extra.length, f = Object.keys(S.fav).filter(k => S.fav[k]).length;
  const set = (k, n, hot) => { const el = $('[data-badge="' + k + '"]'); if (el) { el.textContent = n || ''; el.style.display = n ? '' : 'none'; el.classList.toggle('hot', !!hot); } };
  set('cumparaturi', c, true); set('retete', DATA.length); const w = planRecipes(weekKey(0)).length; set('', w);
}
function buildShell() {
  const side = $('#side'), nav = h('nav', { class: 'nav', 'aria-label': 'Navigare' });
  ROUTES.forEach(([k, icn, lab]) => {
    if (k in NAV_GROUPS) nav.append(h('div', { class: 'nav-g' }, NAV_GROUPS[k]));
    nav.append(h('a', { href: '#/' + k, 'data-r': k, onclick: () => closeSide() }, ic(icn), h('span', {}, lab), h('span', { class: 'cnt', 'data-badge': k, style: { display: 'none' } })));
    if (k === 'retete') nav.append(h('div', { class: 'subnav', id: 'subnav' }, h('a', { href: '#/retete?s=', 'data-s': '', onclick: () => closeSide() }, h('span', {}, 'Toate')),
      CATS.map(c => h('a', { href: '#/retete?s=' + c.id, 'data-s': c.id, onclick: () => closeSide() }, h('span', { class: 'sn-em' }, c.em), h('span', {}, c.l), h('span', { class: 'cnt' }, DATA.filter(r => r.cat === c.id).length || '')))));
  });
  side.replaceChildren(h('button', { class: 'ico-btn side-close', 'aria-label': 'Închide meniul', onclick: closeSide }, ic('x')),
    h('div', { class: 'brand' }, h('div', { class: 'brand-logo' }, h('img', { class: 'logo-red', src: window.__LOGO__, alt: 'Dashivo' }), h('img', { class: 'logo-white', src: window.__LOGOW__, alt: '' })), h('div', { class: 'brand-app' }, 'REȚETE')), nav,
    h('div', { class: 'side-foot' }, 'DASHIVO', h('br'), 'REȚETE · din Notion · v2.0'));
  const pop = h('div', { class: 'pop', id: 'theme-pop' }), lpop = h('div', { class: 'pop', id: 'lang-pop' });
  const drawPop = () => pop.replaceChildren(h('div', { class: 'pop-t' }, 'Alege designul'), THEMES.map(t => h('button', { class: 'ti' + (S.theme === t.id ? ' on' : ''), onclick: () => { applyTheme(t.id); drawPop(); pop.classList.remove('on'); render(); } }, h('b', {}, t.name), h('small', {}, t.desc))));
  $('#top').replaceChildren(h('button', { class: 'ico-btn burger', id: 'side-toggle', 'aria-label': 'Meniu', onclick: toggleSide }, ic('menu')),
    h('div', { class: 'ttl' }, h('h1', { id: 'ttl-h' }), h('p', { id: 'ttl-p' })),
    h('button', { class: 'ico-btn', 'aria-label': 'Caută (/)', title: 'Căutare rapidă ( / )', onclick: openPalette }, ic('search')),
    h('button', { class: 'ico-btn', 'aria-label': 'Rețetă aleatorie', title: 'Rețetă aleatorie (R)', onclick: randomRecipe }, ic('shuffle')),
    h('a', { class: 'ico-btn', href: '#/cumparaturi', 'aria-label': 'Cumpărături', title: 'Lista de cumpărături' }, ic('cart'), h('span', { class: 'dot', 'data-badge': 'cumparaturi', style: { display: 'none' } })),
    h('div', { class: 'theme-wrap lang-wrap' }, h('button', { class: 'ico-btn lang-btn notr', id: 'langBtn', 'aria-label': 'Language', onclick: e => { e.stopPropagation(); pop.classList.remove('on'); langMenu(lpop); } }), lpop),
    h('div', { class: 'theme-wrap' }, h('button', { class: 'ico-btn', 'aria-label': 'Alege designul', title: 'Design', onclick: e => { e.stopPropagation(); lpop.classList.remove('on'); drawPop(); pop.classList.toggle('on'); } }, ic('palette')), pop));
  langBtnUpdate();
  if (window.__shellClick) document.removeEventListener('click', window.__shellClick);
  window.__shellClick = e => { if (!e.target.closest('.theme-wrap')) { pop.classList.remove('on'); lpop.classList.remove('on'); } };
  document.addEventListener('click', window.__shellClick);
  $('#to-top') && $('#to-top').remove(); $('#tabbar') && $('#tabbar').remove();
  document.body.append(h('button', { id: 'to-top', 'aria-label': 'Sus', onclick: () => scrollTo({ top: 0, behavior: 'smooth' }) }, ic('up', 20)));
  const tabs = [['', 'cal', 'Plan'], ['cumparaturi', 'cart', 'Cumpărături'], ['retete', 'book', 'Rețete'], ['descopera', 'home', 'Descoperă']];
  document.body.append(h('nav', { id: 'tabbar', 'aria-label': 'Navigare rapidă' }, tabs.map(([k, icn, lab]) => h('a', { href: '#/' + k, 'data-t': k }, ic(icn, 22), h('span', {}, lab), k === 'cumparaturi' ? h('i', { class: 'tb-dot', 'data-badge': 'cumparaturi', style: { display: 'none' } }) : null)),
    h('button', { 'aria-label': 'Meniu complet', onclick: toggleSide }, ic('menu', 22), h('span', {}, 'Meniu'))));
}
const isMobile = () => innerWidth <= 960;
function closeSide() { $('#side').classList.remove('on'); $('#back').classList.remove('on'); }
function toggleSide() { if (isMobile()) { $('#side').classList.toggle('on'); $('#back').classList.toggle('on', $('#side').classList.contains('on')); } else document.body.classList.toggle('side-hidden'); }
function randomRecipe() { const p = pool(); if (p.length) go('reteta/' + p[Math.floor(Math.random() * p.length)].n); }

let current = null;
function mount(res) {
  current = res; const v = $('#view'); v.replaceChildren(res.el); $('#ttl-h').textContent = res.title; $('#ttl-p').textContent = res.sub || '';
  document.title = tr('Rețete'); updateBadges();
}
function render() {
  if (parseRoute().name === 'saptamana') { location.replace('#/'); return; }
  const { name, arg } = parseRoute();
  const k = name === 'reteta' ? 'retete' : name;
  const route = ROUTES.find(r => r[0] === name) || (name === 'reteta' ? [null, null, null, () => pageDetail(arg)] : ROUTES[0]);
  $$('.nav a').forEach(a => { const on = a.dataset.r === k; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  let res; try { res = route[3](arg); } catch (e) { console.error(e); res = { title: 'Eroare', sub: '', el: h('div', { class: 'page' }, h('div', { class: 'card empty' }, 'A apărut o eroare: ' + e.message)) }; }
  mount(res); closeSide();
  $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.t === k));
  const sub = $('#subnav'); if (sub) { sub.classList.toggle('open', k === 'retete'); $$('a', sub).forEach(a => a.classList.toggle('on', name === 'retete' && a.dataset.s === F.cat)); }
}
let lastHash = null, clickNav = false;
const scrollPos = {};
document.addEventListener('click', e => { if (e.target.closest('a[href^="#/"]')) clickNav = true; }, true);
addEventListener('scroll', () => { if (lastHash != null) scrollPos[lastHash] = scrollY; const t = $('#to-top'); if (t) t.classList.toggle('on', scrollY > 900); }, { passive: true });
addEventListener('hashchange', () => {
  const k = location.hash.split('?')[0], fresh = k !== lastHash, back = !clickNav && scrollPos[k] != null;
  lastHash = k; clickNav = false; render();
  if (back) { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, scrollPos[k]); document.documentElement.style.scrollBehavior = ''; }
  else if (fresh) { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); document.documentElement.style.scrollBehavior = ''; }
});

/* ---------- paletă de comenzi / căutare rapidă ---------- */
function openPalette() {
  if ($('.pal.cmd')) return;
  const back = h('div', { class: 'back on' }), list = h('div', { class: 'res' }); let idx = 0, items = [];
  const close = () => { back.remove(); box.remove(); };
  const pages = ROUTES.map(([k, , lab]) => ({ t: lab, s: 'pagină', fn: () => go(k) }));
  const acts = [{ t: 'Rețetă aleatorie', s: 'acțiune', fn: randomRecipe }, { t: 'Generează meniul', s: 'acțiune', fn: () => { if (parseRoute().name !== '') go(''); setTimeout(openGenerator, 60); } }, { t: 'Rețete rapide (≤ 10 min)', s: 'filtru', fn: () => go('retete?t=10') }, { t: 'Doar favorite', s: 'filtru', fn: () => go('retete?f=1') }];
  const inp = h('input', { type: 'search', placeholder: 'Caută rețete, ingrediente sau pagini…', 'aria-label': 'Căutare', oninput: () => { idx = 0; draw(); }, onkeydown: e => {
    if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); mark(); e.preventDefault(); } else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); mark(); e.preventDefault(); }
    else if (e.key === 'Enter' && items[idx]) { close(); items[idx].fn(); } else if (e.key === 'Escape') close(); } });
  const mark = () => { [...list.children].forEach((c, i) => c.classList.toggle('on', i === idx)); const c = list.children[idx]; if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); };
  const draw = () => {
    const q = fold(inp.value.trim()); list.replaceChildren();
    const rs = DATA.filter(r => !q || fold(r.title + ' ' + r.ingredients.join(' ') + ' ' + r.proteins.join(' ')).includes(q)).slice(0, q ? 12 : 5).map(r => ({ t: pad(r.n) + ' · ' + r.title, s: DIETS[r.diet] + (r.minutes ? ' · ' + r.minutes + ' min' : ''), fn: () => go('reteta/' + r.n), r }));
    items = [...rs, ...[...pages, ...acts].filter(x => !q || fold(x.t).includes(q))];
    if (!items.length) list.append(h('div', { class: 'empty' }, 'Nimic găsit'));
    items.forEach((x, i) => list.append(h('div', { class: 'it' + (i === idx ? ' on' : ''), onclick: () => { close(); x.fn(); } }, x.r ? thumb(x.r, 'sm') : null, h('div', { class: 'grow' }, h('b', {}, x.t)), h('small', {}, x.s))));
  };
  const box = h('div', { class: 'modal on pal cmd' }, inp, list); back.onclick = close; document.body.append(back, box); draw(); inp.focus();
}
addEventListener('keydown', e => {
  const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || $('.modal.on')) return;
  const k = e.key.toLowerCase();
  if (k === '/') { e.preventDefault(); openPalette(); } else if (k === 'r') randomRecipe(); else if (k === 'h') go(''); else if (k === 'l') go('cumparaturi');
  else if (k === 'g') { const b = $('.act-r .btn.pri'); if (parseRoute().name === 'reteta' && b) b.click(); }
});

/* ---------- cronometre ---------- */
const timers = [];
function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25, 0.5].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.2, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.2); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.22); }); } catch (e) { } if (navigator.vibrate) navigator.vibrate([300, 150, 300]); }
function startTimer(mins, label) {
  timers.push({ end: Date.now() + mins * 60000, label, mins, done: false }); drawTimers();
  if (!timerTick) timerTick = setInterval(drawTimers, 1000); toast('Cronometru pornit: ' + mins + ' min');
}
function drawTimers() {
  let box = $('#timers'); if (!box) { box = h('div', { id: 'timers' }); document.body.append(box); }
  const now = Date.now();
  timers.forEach(t => { if (!t.done && t.end <= now) { t.done = true; beep(); toast('⏰ Gata: ' + t.label); } });
  box.replaceChildren(timers.map((t, i) => { const left = Math.max(0, Math.round((t.end - now) / 1000)), m = Math.floor(left / 60), s = left % 60;
    return h('div', { class: 'tm' + (t.done ? ' done' : '') }, ic('timer', 16), h('div', { class: 'grow' }, h('b', {}, t.done ? 'Gata!' : pad2(m) + ':' + pad2(s)), h('small', {}, t.label)), h('button', { class: 'ib sm', 'aria-label': 'Oprește', onclick: () => { timers.splice(i, 1); drawTimers(); } }, ic('x', 13))); }));
  if (!timers.length) { clearInterval(timerTick); timerTick = null; box.remove(); }
}
const pad2 = n => String(n).padStart(2, '0');

/* ---------- mod gătit ---------- */
function openCook(r, servings) {
  const sv = servings || r.servings || 1, f = sv / (r.servings || 1), steps = r.steps, ings = r.ings;
  let i = -1, lock = null; const ov = h('div', { class: 'cook' }), body = h('div', { class: 'ck-body' });
  const close = () => { document.removeEventListener('keydown', key); if (lock) lock.release().catch(() => { }); ov.remove(); document.body.classList.remove('noscroll'); };
  const key = e => { if (e.key === 'ArrowRight') { i = Math.min(steps.length, i + 1); draw(); } else if (e.key === 'ArrowLeft') { i = Math.max(-1, i - 1); draw(); } else if (e.key === 'Escape') close(); };
  const draw = () => {
    body.replaceChildren();
    if (i < 0) body.append(h('h2', {}, 'Ingrediente'), h('p', { class: 'muted' }, sv + (sv === 1 ? ' porție' : ' porții')), h('ul', { class: 'ck-ing' }, ings.map(x => h('li', {}, h('label', {}, h('input', { class: 'ck', type: 'checkbox' }), h('span', {}, fmtIng(x, f)))))));
    else if (i >= steps.length) body.append(h('div', { class: 'ck-done' }, h('div', { style: { fontSize: '64px' } }, '🍽️'), h('h2', {}, 'Poftă bună!'), h('button', { class: 'btn pri lg', onclick: () => { logCook(r, todayStr()); toast('Notat în jurnal'); close(); } }, ic('check'), 'Am gătit-o'), h('button', { class: 'btn', onclick: close }, 'Închide')));
    else { const m = stepsMinutes(steps[i]); body.append(h('div', { class: 'ck-n' }, 'Pasul ' + (i + 1) + ' din ' + steps.length), h('p', { class: 'ck-s' }, steps[i]), m ? h('button', { class: 'btn lg', onclick: () => startTimer(m, r.title + ' · pasul ' + (i + 1)) }, ic('timer'), 'Cronometru ' + m + ' min') : ''); }
    bar.style.width = Math.max(0, Math.min(1, (i + 1) / (steps.length + 1))) * 100 + '%';
    prev.disabled = i < 0; next.style.visibility = i >= steps.length ? 'hidden' : '';
  };
  const bar = h('i'), prev = h('button', { class: 'btn lg', onclick: () => { i = Math.max(-1, i - 1); draw(); } }, ic('left'), 'Înapoi'), next = h('button', { class: 'btn pri lg', onclick: () => { i = Math.min(steps.length, i + 1); draw(); } }, 'Înainte', ic('right'));
  ov.append(h('div', { class: 'ck-top' }, h('b', {}, r.title), h('span', { class: 'sp' }), h('button', { class: 'ico-btn', 'aria-label': 'Închide', onclick: close }, ic('x'))), h('div', { class: 'pbar g' }, bar), body, h('div', { class: 'ck-nav' }, prev, next));
  document.body.append(ov); document.body.classList.add('noscroll'); document.addEventListener('keydown', key); draw();
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => lock = l).catch(() => { });
}

/* ---------- start ---------- */
loadState(); normalizePlan(); applyTheme(S.theme); applyScale(); buildShell(); lastHash = location.hash.split('?')[0]; render(); I18N.apply(); I18N.observe();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
