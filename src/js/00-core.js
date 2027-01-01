'use strict';
/* ================= Dashivo Rețete · core ================= */
const DATA = window.__RECIPES__, AISLES = window.__AISLES__, META = window.__META__;
DATA.forEach((r, i) => { r.rk = i; });   /* ordinea: cele mai celebre primele */
const BY_ID = new Map(DATA.map(r => [r.n, r]));
const RO_DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const RO_DAYS_S = ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'];
const RO_MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const SLOTS = [['b', 'Mic dejun', '🌅'], ['l', 'Prânz', '☀️'], ['s', 'Gustare', '🍎'], ['d', 'Cină', '🌙']];
const DIETS = { carne: 'Carne', 'pește': 'Pește', vegetarian: 'Vegetarian', vegan: 'Vegetal' };
const PROTS = ['pui', 'curcan', 'vită', 'porc', 'miel', 'somon', 'păstrăv', 'cod', 'ton', 'sardine', 'creveți', 'fructe de mare', 'ou', 'tofu', 'leguminoase', 'lactate'];
const LEVELS = ['Ușor', 'Mediu', 'Avansat'];
const LEVEL_HINT = { 'Ușor': 'poate fi gătită și după o zi de lucru, fără tehnică specială.', 'Mediu': 'cere atenție la câțiva pași (temperatură, timpi), dar rămâne accesibilă.', 'Avansat': 'merită rezervată pentru weekend: cere timp, mai multe etape și puțină tehnică.' };

const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const pad = n => String(n).padStart(2, '0');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---- DOM helper ---- */

['append','replaceChildren','prepend'].forEach(m => { const o = Element.prototype[m]; Element.prototype[m] = function (...a) { return o.apply(this, a.flat(Infinity).filter(x => x != null && x !== false)); }; });

const CATS = [
  { id: 'mic-dejun', em: '🍳', l: 'Mic dejun', d: 'Ovăz, iaurt, ouă, pancakes, omlete' },
  { id: 'supe', em: '🍲', l: 'Supe & ciorbe', d: 'Ciorbe, supe și creme din toată lumea' },
  { id: 'mancare-gatita', em: '🥘', l: 'Mâncare gătită', d: 'Tocănițe, chili, curry, preparate cu sos' },
  { id: 'carne-peste', em: '🍗', l: 'Carne & pește', d: 'Pui, vită, pește la tigaie sau cuptor, clasice de restaurant' },
  { id: 'paste', em: '🍝', l: 'Paste, risotto & pizza', d: 'Italia clasică: carbonara, lasagna, risotto, pizza' },
  { id: 'cereale-vegetal', em: '🥦', l: 'Cereale & vegetal', d: 'Quinoa, bulgur, tofu, orez, legume umplute' },
  { id: 'salate', em: '🥗', l: 'Salate & bowl-uri', d: 'Preparate reci, de la Caesar la poke' },
  { id: 'sandvisuri', em: '🥪', l: 'Sandvișuri & wrap-uri', d: 'Rapide, de la wrap la croque monsieur' },
  { id: 'gustari', em: '🧀', l: 'Gustări & aperitive', d: 'Iaurt, brânză, creme, gustări reci și calde' },
  { id: 'asia', em: '🥢', l: 'Asia', d: 'Thailanda, Japonia, Coreea, China, Vietnam' },
  { id: 'india', em: '🍛', l: 'India', d: 'Curry, biryani, dal, paneer, naan' },
  { id: 'mediterana', em: '🫒', l: 'Mediterana & Orient', d: 'Grecia, Spania, Turcia, Liban, Maroc' },
  { id: 'romania', em: '🇷🇴', l: 'România & Europa de Est', d: 'Sarmale, mici, zacuscă, cozonac, papanași, ciorbe, plăcinte' },
  { id: 'europa', em: '🥨', l: 'Europa de Vest & Nord', d: 'Franța, Germania, Spania, Portugalia, Scandinavia, Anglia' },
  { id: 'mexic', em: '🌮', l: 'Mexic & America Latină', d: 'Tacos, fajitas, ceviche, empanadas' },
  { id: 'clasice', em: '🍔', l: 'Clasice americane & britanice', d: 'Burger, mac & cheese, fish & chips, BBQ' },
  { id: 'panificatie', em: '🥖', l: 'Pâine & patiserie', d: 'Pâine, focaccia, chifle, bagels, lipii, grisine' },
  { id: 'conserve', em: '🫙', l: 'Conserve, dulcețuri & murături', d: 'Zacuscă, gemuri, compoturi, murături, sosuri de casă' },
  { id: 'bauturi', em: '🥤', l: 'Băuturi & smoothie', d: 'Limonade, socată, cocktailuri clasice, vin fiert' },
  { id: 'desert', em: '🍰', l: 'Deserturi', d: 'Tiramisu, cheesecake, brownies, baklava, cozonac, papanași' }
];
/* secțiunile fără nicio rețetă cu fotografie nu se afișează */
CATS.splice(0, CATS.length, ...CATS.filter(c => DATA.some(r => r.cat === c.id)));
const CAT_BY = Object.fromEntries(CATS.map(c => [c.id, c]));
const impact = t => h('p', { class: 'impact' }, h('b', {}, 'Impact: '), t);
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'checked' || k === 'value' || k === 'disabled' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  (function add(list) { for (const c of list) { if (c == null || c === false) continue; if (Array.isArray(c)) add(c); else e.append(c.nodeType ? c : document.createTextNode(String(c))); } })(kids);
  return e;
}
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---- icons (stroke) ---- */
const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  book: '<path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4z"/><path d="M20 4h-6a3 3 0 00-1 .2V20a2 2 0 012-2h5z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 12.2a2 2 0 002 1.6h8.2a2 2 0 002-1.5L21 8H6"/>',
  fridge: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 10h14M9 6v1M9 13v3"/>',
  log: '<path d="M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  heart: '<path d="M20.8 5.6a5.2 5.2 0 00-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 00-7.4 7.4L12 21.8l8.8-8.8a5.2 5.2 0 000-7.4z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M17 4.5a3.5 3.5 0 010 7M22 20c0-2.6-1.7-4.6-4.5-5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>', shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a1 1 0 01-1-1v-6a1 1 0 011-1h16a1 1 0 011 1v6a1 1 0 01-1 1h-2"/><rect x="6" y="14" width="12" height="7"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1"/>',
  left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>', star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', ext: '<path d="M14 3h7v7M10 14L21 3M18 14v5a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h5"/>',
  down: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', up: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 100 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4a4.6 4.6 0 004.6-4.6C22 6 17.5 2 12 2z"/>',
  leaf: '<path d="M11 20A7 7 0 014 13C4 7 9 4 20 4c0 11-3 16-9 16zM4 21c3-5 6-8 11-11"/>', fire: '<path d="M12 22c4 0 7-2.7 7-7 0-3-2-5.2-3.5-7C14.3 6.6 14 4 13 2c-3 3-7 6-7 12 0 5 2.7 8 6 8z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9H6M24 9h-2M17.8 6.2L19 5M17.8 11.8L19 13M3 21l9-9M12.2 6.2L11 5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
  bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/>', eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>', ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'
};

Object.entries({
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', minus: '<path d="M5 12h14"/>', right: '<path d="M9 5l7 7-7 7"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', up: '<path d="M12 16V4M6 9l6-6 6 6M4 20h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>'
}).forEach(([k, v]) => { if (!ICONS[k]) ICONS[k] = v; });
function ic(name, size) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[name] || '';
  if (size) { s.style.width = size + 'px'; s.style.height = size + 'px'; }
  return s;
}

/* ---- state (localStorage with in-memory fallback) ---- */
const KEY = 'dashivo-recipes-v1';
const DEF = () => ({ v: 1, presets: [], hideR: {}, fav: {}, rating: {}, notes: {}, log: [], plan: {}, cart: {}, checked: {}, extra: [], prices: {}, pantry: {}, staples: true, hideHave: false, showPrices: false, theme: 'dashivo', scale: 1, view: 'grid', sort: 'n', excl: [], chk: {}, mp: null, tpl: [], planCart: {}, planView: null });
let memStore = null, S = DEF();
function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { raw = memStore; }
  if (raw) { try { S = Object.assign(DEF(), JSON.parse(raw)); } catch (e) { S = DEF(); } }
}
let saveT = 0;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => { const s = JSON.stringify(S); try { localStorage.setItem(KEY, s); } catch (e) { memStore = s; } }, 120);
}
loadState();

/* ---- dates ---- */
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayStr = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function mondayOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmtDay = d => RO_DAYS_S[(d.getDay() + 6) % 7] + ', ' + d.getDate() + ' ' + RO_MONTHS[d.getMonth()].slice(0, 3);
const fmtLong = s => { const d = parseYmd(s); return RO_DAYS[(d.getDay() + 6) % 7] + ', ' + d.getDate() + ' ' + RO_MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };

/* ---- recipe helpers ---- */
const isCooked = r => !!r.cooked || S.log.some(l => l.id === r.n);
const cookCount = r => S.log.filter(l => l.id === r.n).length + (r.cooked && !S.log.some(l => l.id === r.n) ? 1 : 0);
const lastCooked = r => { const d = S.log.filter(l => l.id === r.n && l.date).map(l => l.date).sort().pop(); return d || null; };
/* poze externe care nu se mai încarcă: rețeta iese din liste până la următoarea deschidere (regula „fără poză nu apare”) */
const NOIMG = new Set(); let imgOK = false;
const excluded = r => NOIMG.has(r.n) || (S.hideR && S.hideR[r.n]) || (S.excl.length && r.ings.some(i => S.excl.includes(i.canon)));
const pool = () => DATA.filter(r => !excluded(r));
const SIDE_CATS = new Set(['desert', 'bauturi', 'panificatie', 'conserve']);
const mealPool = () => pool().filter(r => !SIDE_CATS.has(r.cat));
const CUISINES = Object.entries(DATA.reduce((m, r) => { if (r.cuisine) m[r.cuisine] = (m[r.cuisine] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ro'));
function hashStr(s) { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; }
function stepsMinutes(text) {
  const m = /(\d+)\s*[–-]\s*(\d+)\s*minute/.exec(text) || /(\d+)\s*minute/.exec(text);
  return m ? parseInt(m[2] || m[1], 10) : 0;
}

/* ---- quantity formatting ---- */
const PLURAL = { 'lingură': 'linguri', 'linguriță': 'lingurițe', felie: 'felii', 'cățel': 'căței', 'mână': 'mâini' };
function fmtNum(q) {
  const w = Math.floor(q + 1e-9), f = q - w, fr = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
  for (const k in fr) if (Math.abs(f - k) < 0.04) return (w ? w : '') + fr[k];
  if (Math.abs(f) < 0.04) return String(w);
  if (Math.abs(f - 1) < 0.04) return String(w + 1);
  return String(Math.round(q * 10) / 10).replace('.', ',');
}
function fmtQtyUnit(q, unit) {
  if (unit === 'g') { return q >= 1000 ? fmtNum(q / 1000) + ' kg' : Math.round(q / (q > 40 ? 5 : 1)) * (q > 40 ? 5 : 1) + ' g'; }
  if (unit === 'ml') return (q >= 1000 ? fmtNum(q / 1000) + ' l' : Math.round(q / 5) * 5 + ' ml');
  if (unit === 'kg' || unit === 'l') return fmtNum(q) + ' ' + unit;
  if (!unit) return fmtNum(q) + ' buc';
  return fmtNum(q) + ' ' + (q > 1.04 && PLURAL[unit] ? PLURAL[unit] : unit);
}
function fmtIng(i, f) {
  if (i.qty == null) return i.name;
  const q = i.qty * f;
  if (!i.unit) return (q > 1.04 ? fmtNum(q) + ' × ' : fmtNum(q) + ' ') + i.name + (i.note ? ' (' + i.note + ')' : '');
  return fmtQtyUnit(q, i.unit) + ' ' + i.name + (i.note ? ' (' + i.note + ')' : '');
}

/* ---- toasts / confirm ---- */
function toast(msg, action) {
  let box = $('#toasts'); if (!box) { box = h('div', { id: 'toasts' }); document.body.append(box); }
  const t = h('div', { class: 'toast' }, h('span', {}, msg), action ? h('button', { onclick: () => { action.fn(); t.remove(); } }, action.label) : null);
  box.append(t); setTimeout(() => t.remove(), action ? 6500 : 2800);
}
function ask(msg, okLabel = 'Confirmă') {
  return new Promise(res => {
    const back = h('div', { class: 'back on' });
    const done = v => { back.remove(); box.remove(); res(v); };
    const box = h('div', { class: 'modal on dlg' }, h('div', { class: 'dlg-b' }, h('p', {}, msg), h('div', { class: 'row', style: { justifyContent: 'flex-end' } },
      h('button', { class: 'btn ghost', onclick: () => done(false) }, 'Anulează'), h('button', { class: 'btn pri', onclick: () => done(true) }, okLabel))));
    back.onclick = () => done(false); document.body.append(back, box);
  });
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = h('textarea', { style: { position: 'fixed', opacity: 0 } }); ta.value = t; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { } ta.remove(); return ok;
  }
}
async function shareText(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  toast((await copyText(text)) ? 'Copiat în clipboard' : 'Nu am putut copia');
}

/* ---- thumbnails ---- */
function thumb(r, cls = '') {
  const hue = hashStr(r.title) % 360;
  const box = h('div', { class: 'thumb ' + cls, style: { '--hue': hue } }, h('span', { class: 'th-em' }, r.icon || '🍽️'));
  if (r.img) {
    const im = h('img', { alt: r.title, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
    if (r.thumb && cls !== 'big') { if (!/\bsm\b/.test(cls)) { im.sizes = '(max-width: 560px) 46vw, 340px'; im.srcset = r.thumb + ' 480w, ' + r.img + ' 1000w'; } im.src = r.thumb; }   /* poza mică în liste, cea mare pe ecrane dense */
    else im.src = r.img;
    let tries = 0;
    im.addEventListener('load', () => { if (/^https?:/.test(r.img)) imgOK = true; });   /* dovadă că rețeaua merge; pozele locale nu contează */
    im.addEventListener('error', () => {
      if (!tries++) { setTimeout(() => { im.src = r.img; }, 1800); return; }   /* o a doua încercare, apoi renunță */
      im.remove();
      if (/^https?:/.test(r.img) && imgOK && navigator.onLine) { NOIMG.add(r.n); const c = box.closest('.rcard'); if (c) c.remove(); }
    });
    box.append(im);
  }
  return box;
}
function stars(val, onset, size) {
  return h('span', { class: 'stars', role: onset ? 'radiogroup' : null }, [1, 2, 3, 4, 5].map(i => h('button', { class: 'star' + (i <= val ? ' on' : ''), type: 'button', 'aria-label': i + ' stele', onclick: onset ? e => { e.stopPropagation(); onset(i === val ? 0 : i); } : null, disabled: !onset }, ic('star', size))));
}
const go = p => { location.hash = '#/' + p; };
const link = (p, ...k) => h('a', { href: '#/' + p }, ...k);

/* ---- charts ---- */
const CHART = ['#c8000a', '#1f1517', '#e5484f', '#8c8082', '#2b8a4b', '#2f6fb8', '#b7791f', '#7b52b8', '#d9703f', '#3a9a9a', '#a0306e', '#6b7280'];
function donut(items, centerTop, centerSub) {
  const total = items.reduce((s, x) => s + x.v, 0) || 1, R = 70, C = 2 * Math.PI * R; let off = 0;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 180 180');
  svg.innerHTML = '<circle class="track" cx="90" cy="90" r="' + R + '"/>';
  items.forEach((x, i) => {
    const len = x.v / total * C, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', 90); c.setAttribute('cy', 90); c.setAttribute('r', R); c.setAttribute('stroke', x.c || CHART[i % CHART.length]);
    c.setAttribute('stroke-dasharray', len + ' ' + (C - len)); c.setAttribute('stroke-dashoffset', -off); off += len;
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = x.l + ': ' + x.v; c.append(t); svg.append(c);
  });
  return h('div', { class: 'donut-w' }, h('div', { class: 'donut' }, svg, h('div', { class: 'ctr' }, h('b', {}, centerTop), h('small', {}, centerSub))),
    h('div', { class: 'legend' }, items.map((x, i) => h('div', {}, h('i', { style: { background: x.c || CHART[i % CHART.length] } }), x.l, h('b', {}, x.v)))));
}
function bars(items, fmt) {
  const mx = Math.max(1, ...items.map(x => x.v));
  return h('div', { class: 'hb' }, items.map(x => h('div', { class: 'r' }, h('span', { title: x.l }, x.l), h('div', { class: 't' }, h('i', { style: { width: (x.v / mx * 100) + '%' } })), h('b', {}, fmt ? fmt(x.v) : x.v))));
}
