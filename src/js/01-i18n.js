'use strict';
/* ================= Limbi: standard Dashivo (buton cu steag · EN DE FR ES IT RO) =================
   Textul sursă al site-ului este în română. Traducerile sunt un tabel „text român → text tradus”
   (window.__I18N_SRC__ + câte un tablou aliniat pe limbă în <script type="application/json" id="i18n-xx">).
   Un MutationObserver traduce textul și atributele (title, placeholder, aria-label) la orice schimbare din pagină. */
const LANG_KEY = 'dashivo-lang';
const LANGS = [
  { code: 'en', name: 'English', country: 'United States', locale: 'en-US' },
  { code: 'de', name: 'Deutsch', country: 'Deutschland', locale: 'de-DE' },
  { code: 'fr', name: 'Français', country: 'France', locale: 'fr-FR' },
  { code: 'es', name: 'Español', country: 'España', locale: 'es-ES' },
  { code: 'it', name: 'Italiano', country: 'Italia', locale: 'it-IT' },
  { code: 'ro', name: 'Română', country: 'România', locale: 'ro-RO' }
];
const NUMRE = /\d*[¼½¾]|\d+(?:[.,]\d+)?/g;
const UNIT_SRC = ['linguriță', 'lingurițe', 'lingură', 'linguri', 'cățel', 'căței', 'felie', 'felii', 'vârf', 'mână', 'mâini', 'litru', 'litri', 'buc', 'kg', 'ml', 'g', 'l'];
const UNIT_RE = new RegExp('^(' + UNIT_SRC.join('|') + ')\\s+(.*)$');
const UNIT_ONLY = new RegExp('^(\\d*[¼½¾]|\\d+(?:[.,]\\d+)?)\\s*(' + UNIT_SRC.join('|') + ')$');
const EMO_RE = /^([\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF\uFE0F\u200D♥★☆✓✕✗⚡➕➖▶▼▲●○◀]+)\s+/u;
const ING_RE = /^(\d*[¼½¾]|\d+(?:[.,]\d+)?)\s*(×\s*)?(.*)$/;
const I18N = {
  lang: 'ro', locale: 'ro-RO', map: new Map(), cache: {}, mo: null, cfg: null,
  detect() {
    let saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) { const m = /dv-lang=(\w\w)/.exec(window.name); saved = m && m[1]; }
    if (saved && LANGS.some(l => l.code === saved)) return saved;
    const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return LANGS.some(l => l.code === nav) ? nav : 'en';
  },
  save(code) { try { localStorage.setItem(LANG_KEY, code); } catch (e) { window.name = String(window.name).replace(/dv-lang=\w\w/, '') + ' dv-lang=' + code; } },
  load(code) {
    const m = new Map(); this.map = m;
    if (code === 'ro') return;
    const el = document.getElementById('i18n-' + code), src = window.__I18N_SRC__ || [];
    if (!el) return;
    let vals = []; try { vals = JSON.parse(el.textContent); } catch (e) { console.error(e); }
    for (let i = 0; i < src.length; i++) if (vals[i]) m.set(src[i], vals[i]);
  },
  set(code, silent) {
    const L = LANGS.find(l => l.code === code) || LANGS.find(l => l.code === 'ro');
    this.lang = L.code; this.locale = L.locale; this.cache = {}; document.documentElement.lang = L.code;
    this.load(L.code); this.localeNames();
    if (!silent) this.save(L.code);
  },
  localeNames() {
    if (this.lang === 'ro') {
      RO_DAYS.splice(0, 7, 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'); RO_DAYS_S.splice(0, 7, 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum');
      RO_MONTHS.splice(0, 12, 'ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'); return;
    }
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    for (let m = 0; m < 12; m++) RO_MONTHS[m] = new Date(2023, m, 1).toLocaleDateString(this.locale, { month: 'long' });
    for (let d = 0; d < 7; d++) {
      const dt = new Date(2023, 0, 2 + d); // 2 ian. 2023 = luni
      RO_DAYS[d] = cap(dt.toLocaleDateString(this.locale, { weekday: 'long' }));
      RO_DAYS_S[d] = cap(dt.toLocaleDateString(this.locale, { weekday: 'short' }).replace(/\.$/, '')).slice(0, 3);
    }
  },
  num(x) { return this.lang === 'en' ? x.replace(/(\d),(\d)/, '$1.$2') : x; },
  fill(v, nums) { return v.replace(/\{(\d+)\}/g, (_, i) => this.num(nums[+i] || '')); },
  tr(s) {
    if (this.lang === 'ro' || !s) return s;
    const c = this.cache; if (s in c) return c[s];
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
    let out = core ? this.core(core) : core;
    return c[s] = out === core ? s : lead + out + trail;
  },
  core(core) {
    const m = this.map; let v = m.get(core); if (v != null) return v;
    const nums = [], key = core.replace(NUMRE, x => { nums.push(x); return '{' + (nums.length - 1) + '}'; });
    if (nums.length) { v = m.get(key); if (v != null) return this.fill(v, nums); v = this.ingLine(core); if (v != null) return v; }
    const em = EMO_RE.exec(core); if (em) { const x = this.tr(core.slice(em[0].length)); if (x !== core.slice(em[0].length)) return em[1] + ' ' + x; }
    const uo = UNIT_ONLY.exec(core); if (uo) { const u = this.map.get(uo[2]); if (u != null) return this.num(uo[1]) + ' ' + u; }
    for (const sep of [' · ', ' — ', ' + ', ', ']) if (core.includes(sep)) { const parts = core.split(sep), t = parts.map(p => this.tr(p)); if (t.some((x, k) => x !== parts[k])) return t.join(sep); }
    const ci = core.indexOf(': '); if (ci > 0 && ci <= 40 && !/[():]/.test(core.slice(0, ci)) && core.slice(0, ci).split(' ').length <= 4) { const a = core.slice(0, ci), b = core.slice(ci + 2), ta = this.tr(a), tb = this.tr(b); if (ta !== a || tb !== b) return ta + ': ' + tb; }
    if (core.endsWith(':')) { const x = this.tr(core.slice(0, -1)); if (x !== core.slice(0, -1)) return x + ':'; }
    if (core.startsWith('↳ ')) { const x = this.tr(core.slice(2)); if (x !== core.slice(2)) return '↳ ' + x; }
    const f = core.charAt(0), lo = f.toLowerCase(), up = f.toUpperCase();
    if (f !== lo) { v = m.get(lo + core.slice(1)); if (v != null) return v.charAt(0).toUpperCase() + v.slice(1); }
    else if (f !== up) { v = m.get(up + core.slice(1)); if (v != null) return v.charAt(0).toLowerCase() + v.slice(1); }
    return core;
  },
  /* linie de ingredient „2 linguri ulei (nota)” → cantitate + unitate + nume tradus */
  ingLine(core) {
    const q = ING_RE.exec(core); if (!q) return null;
    let rest = q[3], unit = null; const um = UNIT_RE.exec(rest); if (um) { unit = um[1]; rest = um[2].replace(/^de\s+/, ''); }
    let note = null; const nm = /^(.*?)\s*\(([^)]*)\)$/.exec(rest); if (nm) { rest = nm[1]; note = nm[2]; }
    let name = this.map.get(rest);
    if (name == null) { const nn = []; const k = rest.replace(NUMRE, x => { nn.push(x); return '{' + (nn.length - 1) + '}'; }); const t = nn.length ? this.map.get(k) : null; if (t == null) return null; name = this.fill(t, nn); }
    let u = ''; if (unit) { u = this.map.get(unit); if (u == null) return null; }
    const qty = this.num(q[1]);
    return qty + (unit ? ' ' + u + ' ' : (q[2] ? ' × ' : ' ')) + name + (note ? ' (' + (this.map.get(note) || note) + ')' : '');
  },
  /* ---- DOM ---- */
  skip(n) { const p = n.parentNode; return !p || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(p.nodeName) || !!(p.closest && p.closest('.notr')); },
  text(n) {
    if (this.skip(n)) return;
    if (n._tr !== undefined && n.nodeValue === n._tr) { const v = this.tr(n._en); if (v !== n.nodeValue) n.nodeValue = v; n._tr = v; return; }
    n._en = n.nodeValue; const v = this.tr(n._en); n._tr = v; if (v !== n.nodeValue) n.nodeValue = v;
  },
  attrs(el) {
    for (const a of ['title', 'placeholder', 'aria-label']) {
      if (!el.hasAttribute(a)) continue; const store = el._ia || (el._ia = {}), cur = el.getAttribute(a), st = store[a];
      const en = st && st.tr === cur ? st.en : cur, v = this.tr(en); store[a] = { en, tr: v }; if (v !== cur) el.setAttribute(a, v);
    }
  },
  apply(root) {
    root = root || document.body;
    if (root.nodeType === 3) return this.text(root);
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) this.text(n);
    if (root.matches && root.matches('[title],[placeholder],[aria-label]')) this.attrs(root);
    root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(e => this.attrs(e));
  },
  observe() {
    this.mo = new MutationObserver(recs => {
      this.mo.disconnect();
      try {
        for (const r of recs) {
          if (r.type === 'childList') r.addedNodes.forEach(n => this.apply(n));
          else if (r.type === 'characterData') this.text(r.target);
          else if (r.type === 'attributes') this.attrs(r.target);
        }
      } finally { this.mo.observe(document.body, this.cfg); }
    });
    this.cfg = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] };
    this.mo.observe(document.body, this.cfg);
  }
};
/* tr(): traduce un text român (pentru textele create în cod: clipboard, toast, titlul paginii) */
const tr = s => I18N.tr(s);
/* tf(): șablon cu {0} {1}… ; argumentele care sunt texte românești se traduc și ele */
const tf = (tpl, ...a) => I18N.tr(tpl).replace(/\{(\d+)\}/g, (_, i) => { const v = a[+i]; return typeof v === 'string' ? I18N.tr(v) : String(v == null ? '' : v); });
/* nume de ingredient/titlu în limba curentă (pentru căutare și sugestii) */
const trName = s => I18N.tr(s);
const lang0 = I18N.detect(); I18N.set(lang0, true);

const flagSvg = (code, w = 28) => {
  const h_ = Math.round(w * 2 / 3), id = 'fc' + code + w + Math.floor(Math.random() * 1e5);
  const bands = { de: ['h', ['#000000', '#dd0000', '#ffce00']], fr: ['v', ['#0055a4', '#ffffff', '#ef4135']], it: ['v', ['#009246', '#ffffff', '#ce2b37']], ro: ['v', ['#002b7f', '#fcd116', '#ce1126']], es: ['h', ['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]] }[code];
  let body = '';
  if (code === 'en') {
    const sh = 40 / 13;
    for (let k = 0; k < 13; k++) body += `<rect x="0" y="${(k * sh).toFixed(3)}" width="60" height="${(sh + .06).toFixed(3)}" fill="${k % 2 ? '#ffffff' : '#bf0a30'}"/>`;
    body += `<rect x="0" y="0" width="26" height="${(sh * 7).toFixed(3)}" fill="#002868"/>`;
    for (let r = 0; r < 9; r++) { const n = r % 2 ? 5 : 6, x0 = r % 2 ? 4.3 : 2.2; for (let c = 0; c < n; c++) body += `<circle cx="${(x0 + c * 4.2).toFixed(2)}" cy="${(1.9 + r * 2.3).toFixed(2)}" r=".95" fill="#ffffff"/>`; }
  } else {
    const [dir, cols, wts] = bands, ws = wts || [1, 1, 1], tot = ws.reduce((a, b) => a + b, 0); let off = 0;
    cols.forEach((c, k) => { const sz = ws[k] / tot * (dir === 'h' ? 40 : 60); body += dir === 'h' ? `<rect x="0" y="${off.toFixed(3)}" width="60" height="${(sz + .06).toFixed(3)}" fill="${c}"/>` : `<rect x="${off.toFixed(3)}" y="0" width="${(sz + .06).toFixed(3)}" height="40" fill="${c}"/>`; off += sz; });
  }
  return `<svg viewBox="0 0 60 40" width="${w}" height="${h_}" shape-rendering="geometricPrecision" style="flex:none;display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.28))"><defs><clipPath id="${id}"><rect width="60" height="40" rx="5"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs><g clip-path="url(#${id})">${body}<rect width="60" height="40" fill="url(#${id}g)"/></g><rect x=".5" y=".5" width="59" height="39" rx="4.6" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1"/></svg>`;
};
function langBtnUpdate() {
  const b = document.getElementById('langBtn'); if (!b) return;
  b.innerHTML = flagSvg(I18N.lang, 36) + '<span style="font:800 11px var(--font);letter-spacing:.08em">' + I18N.lang.toUpperCase() + '</span>';
  b.title = LANGS.find(l => l.code === I18N.lang).name;
}
function langMenu(pop) {
  const pick = code => { I18N.set(code); pop.classList.remove('on'); buildShell(); render(); I18N.apply(); langBtnUpdate(); };
  pop.replaceChildren(h('div', { class: 'up notr', style: { marginBottom: '8px' } }, 'Choose your country'),
    h('div', { class: 'tl notr' }, LANGS.map(l => h('div', { class: 'ti lang-i' + (I18N.lang === l.code ? ' lang-on' : ''), role: 'button', tabindex: '0', 'aria-label': l.name, style: { '--c': 'var(--accent)', borderLeftColor: I18N.lang === l.code ? 'var(--accent)' : 'transparent' }, onclick: () => pick(l.code), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(l.code); } } },
      h('span', { style: { display: 'inline-flex' }, html: flagSvg(l.code, 46) }), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'nm' }, l.name), h('div', { class: 'sub' }, l.country)), I18N.lang === l.code ? ic('check', 16) : null))));
  pop.classList.toggle('on');
}
