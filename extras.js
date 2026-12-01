/* IR Currency extras: categories, icons, pull-to-refresh, converter, share-as-image. Loads after app.js. */
(() => {
'use strict';
const L = (f, e) => (state.lang === 'fa' ? f : e);
const spring = 'cubic-bezier(.22,1.25,.36,1)', ease = 'cubic-bezier(.22,1,.36,1)';
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- durable choices: a second copy in IndexedDB survives when localStorage is wiped ---------- */
const KEEP = ['ids', 'theme', 'view', 'lang', 'cat', 'shsty'];
const idb = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('irc-keep', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = () => no(o.error); o.onsuccess = () => { const db = o.result, tx = db.transaction('kv', mode), rq = fn(tx.objectStore('kv')); tx.oncomplete = () => { db.close(); ok(rq.result); }; tx.onabort = tx.onerror = () => { db.close(); no(tx.error); }; }; });
const _set = store.set.bind(store);
store.set = (k, v) => { _set(k, v); if (KEEP.includes(k)) idb('readwrite', s => s.put(JSON.stringify(v), k)).catch(() => {}); };
(async () => {
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* optional */ }
  let lost = true; try { lost = localStorage.getItem('irc.ids') == null; } catch { /* blocked */ }
  if (!lost) { for (const k of KEEP) { try { const v = localStorage.getItem('irc.' + k); if (v != null) await idb('readwrite', s => s.put(v, k)); } catch { /* ignore */ } } return; }
  const sv = {}; for (const k of KEEP) { try { const v = await idb('readonly', s => s.get(k)); if (v != null) { sv[k] = JSON.parse(v); try { localStorage.setItem('irc.' + k, v); } catch { /* ignore */ } } } catch { /* ignore */ } }
  if (!sv.ids) return;
  state.ids = sv.ids.filter(id => byId[id]);
  if (sv.theme) { state.theme = sv.theme; applyTheme(); }
  if (sv.view) state.view = sv.view;
  if (sv.lang) { state.lang = sv.lang; applyLang(); }
  if (sv.cat) cat = sv.cat;
  buildMenu(); buildCats(); render();
})();

/* ---------- FLIP: cards slide to their new place, new ones scale in ---------- */
function flip(fn) {
  const old = new Map([...document.querySelectorAll('#cards .card:not([hidden])')].map(c => [c.dataset.id, c.getBoundingClientRect()]));
  fn();
  if (still() || !old.size) return;
  let n = 0;
  document.querySelectorAll('#cards .card:not([hidden])').forEach(c => {
    const r = c.getBoundingClientRect(), o = old.get(c.dataset.id);
    if (o) { const dx = o.left - r.left, dy = o.top - r.top; if (Math.abs(dx) + Math.abs(dy) > 1) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 300, easing: ease }); }
    else if (r.bottom > 0 && r.top < innerHeight) c.animate([{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: Math.min(n++, 8) * 25, easing: ease, fill: 'backwards' });
  });
}

const XSVG = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ---------- catalog: new assets + categories ---------- */
const CATS = [['fx', 'ارز', 'Currencies'], ['crypto', 'رمزارز', 'Crypto'], ['coin', 'سکه', 'Coins'], ['gold', 'طلا', 'Gold'], ['silver', 'نقره', 'Silver'], ['ounce', 'اونس', 'Ounces'], ['oil', 'نفت', 'Oil']];
const addA = a => { ASSETS.push(a); byId[a.id] = a; };
byId.silver.sym = 'AG999';
[21, 22, 20, 14, 10].forEach(k => addA({ id: 'geram' + k, type: 'gold', en: `Gold ${k}K`, fa: `طلای ${k.toLocaleString('fa-IR')} عیار`, sym: 'GERAM' + k, keys: [], v: 'bar', calc: ['geram24', k / 24], kar: k + 'K' }));
[925, 900, 800].forEach(n => addA({ id: 'silver' + n, type: 'gold', en: `Silver ${n} (gram)`, fa: `نقره ${n.toLocaleString('fa-IR')} (گرم)`, sym: 'AG' + n, keys: [], v: 'silver', calc: ['silver', n / 1000] }));
addA({ id: 'xag', type: 'gold', en: 'Silver Ounce', fa: 'اونس نقره', sym: 'XAG', keys: [], v: 'silver', metal: 'XAG' });
const OIL_COL = { brent: '#f6b93b', wti: '#4cc3ff', opec: '#59d98e' };
[['brent', 'Brent Crude', 'نفت برنت', 'oil_brent'], ['wti', 'WTI Crude', 'نفت وست تگزاس (WTI)', 'oil_nymex'], ['opec', 'OPEC Basket', 'سبد نفت اوپک', 'oil_opec']]
  .forEach(([id, en, fa, key]) => addA({ id, type: 'oil', en, fa, sym: id.toUpperCase(), keys: [key], usdq: true, v: 'oil', col: OIL_COL[id] }));
const COIN = ['sekee', 'sekeb', 'nim', 'rob', 'gerami'], OZ = ['ons', 'xpt', 'xpd', 'xag'];
const catOf = a => (a.type === 'fiat' ? 'fx' : a.type === 'crypto' ? 'crypto' : a.type === 'oil' ? 'oil' : COIN.includes(a.id) ? 'coin' : OZ.includes(a.id) ? 'ounce' : a.v === 'silver' ? 'silver' : 'gold');

const _apply = window.apply;
window.apply = function (before) {
  _apply(before);
  const P = state.prices;
  for (const a of ASSETS) {   // karat golds and silver purities are exact fractions of the 24K / 999 prices
    if (!a.calc) continue;
    const s = P[a.calc[0]], m = a.calc[1]; if (!s) continue;
    const r = { p: +(s.p * m).toPrecision(8), ch: +((s.ch || 0) * m).toPrecision(6) };
    if (isFinite(s.h)) { r.h = s.h * m; r.l = s.l * m; }
    P[a.id] = r;
  }
  let found = false;   // any other oil.* key tgju publishes is added automatically
  for (const k in raw.tg || {}) {
    if (!/^oil/.test(k) || ASSETS.some(a => (a.keys || []).includes(k)) || !(num(raw.tg[k].p) > 0)) continue;
    const n = k.replace(/^oil_?/, '').replace(/_/g, ' ');
    addA({ id: k.replace(/_/g, '-'), type: 'oil', en: 'Oil ' + n, fa: 'نفت ' + n, sym: k.toUpperCase().slice(0, 12), keys: [k], usdq: true, v: 'oil', col: '#c48a4a' }); found = true;
  }
  if (found) { _apply(before); const sv = store.get('ids', []).filter(id => byId[id] && !state.ids.includes(id)); if (sv.length) state.ids.push(...sv); }
};

/* ---------- icons ---------- */
const DEFS = '<defs><linearGradient id="gG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b3"/><stop offset=".45" stop-color="#f4b82e"/><stop offset="1" stop-color="#b87400"/></linearGradient><linearGradient id="gS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#c5cbd4"/><stop offset="1" stop-color="#7d8590"/></linearGradient><linearGradient id="gP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8ff"/><stop offset=".5" stop-color="#b3c2dc"/><stop offset="1" stop-color="#6a7da0"/></linearGradient><linearGradient id="gD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1e8de"/><stop offset=".5" stop-color="#bfa78d"/><stop offset="1" stop-color="#7b6550"/></linearGradient><linearGradient id="gO" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b1b1e"/><stop offset=".45" stop-color="#4a4a52"/><stop offset="1" stop-color="#18181b"/></linearGradient></defs>';
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS}</svg>`);
const ingot = (g, txt) => `<path d="M9 46 18 21h28l9 25z" fill="url(#${g})"/><path d="M18 21h28l-3 7H21z" fill="#fff" opacity=".5"/><path d="M9 46h46v8H9z" fill="url(#${g})"/><path d="M9 46h46v8H9z" fill="#000" opacity=".2"/><path d="M9 46 18 21h28l9 25z" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/><text x="32" y="41" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="700" font-size="${txt.length > 3 ? 9 : 12}" fill="#000" fill-opacity=".55">${txt}</text>`;
const coin = (r, txt) => `<circle cx="32" cy="32" r="${r}" fill="url(#gG)"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#8a5200" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="1.3 1.3"/><circle cx="32" cy="32" r="${r * .8}" fill="none" stroke="#8a5200" stroke-opacity=".5" stroke-width="1.4"/><g fill="none" stroke="#7a4700" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round" transform="translate(32 32) scale(${r / 30 * .85}) translate(-32 -35)"><path d="M32 17v22M24 21c-5 7-3 15 8 20M40 21c5 7 3 15-8 20"/></g><text x="32" y="${32 + r * .66}" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="700" font-size="${Math.max(6, r * .26)}" fill="#6b3d00" fill-opacity=".8">${txt}</text><ellipse cx="${32 - r * .3}" cy="${32 - r * .55}" rx="${r * .45}" ry="${r * .2}" fill="#fff" opacity=".3" transform="rotate(-28 ${32 - r * .3} ${32 - r * .55})"/>`;
const barrel = c => `<rect x="15" y="8" width="34" height="48" rx="9" fill="url(#gO)"/><path d="M15 21h34M15 43h34" stroke="#000" stroke-opacity=".45" stroke-width="2"/><path d="M21 11v42" stroke="#fff" stroke-opacity=".16" stroke-width="3.5" stroke-linecap="round"/><path d="M32 26c-5 6-7.5 9-7.5 12a7.5 7.5 0 0015 0c0-3-2.5-6-7.5-12z" fill="${c}"/><path d="M29 39a3 3 0 003 3" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
const COINS = { sekee: [30, 'EMAMI'], sekeb: [30, 'BAHAR'], nim: [25, '½'], rob: [21, '¼'], gerami: [17, 'G'] }, BARS = { geram18: '18K', geram24: '24K', mesghal: 'MSQ', ons: 'XAU' };
function inner(a) {
  if (COINS[a.id]) return coin(...COINS[a.id]);
  if (a.type === 'oil') return barrel(a.col || '#c48a4a');
  if (a.id === 'xpt') return ingot('gP', 'Pt');
  if (a.id === 'xpd') return ingot('gD', 'Pd');
  if (a.v === 'silver') return ingot('gS', a.id === 'silver' ? '999' : a.id === 'xag' ? 'XAG' : a.id.slice(6));
  return ingot('gG', BARS[a.id] || a.kar || 'Au');
}
const iconSVG = (a, standalone) => `<svg viewBox="0 0 64 64" ${standalone ? 'xmlns="http://www.w3.org/2000/svg" width="256" height="256"' : 'aria-hidden="true"'}>${standalone ? DEFS : ''}${inner(a)}</svg>`;
window.icon = a => {
  if (a.type === 'fiat') return `<span class="ic fl"><img src="https://flagcdn.com/w80/${a.cc}.png" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
  if (a.type === 'crypto') return `<span class="ic cr" style="--c:${a.color}"><i>${a.glyph}</i><img src="https://assets.coincap.io/assets/icons/${a.sym.toLowerCase()}@2x.png" alt="" loading="lazy" decoding="async" onload="this.previousSibling.remove();this.parentNode.style.background='none'" onerror="this.remove()"></span>`;
  return `<span class="ic art">${iconSVG(a)}</span>`;
};
window.tomanIcon = '<span class="ic toman">﷼</span>';

/* ---------- category strip on the main page ---------- */
let cat = store.get('cat', 'all');
const strip = el('div', 'chips cats');
$('#cards').before(strip);
function buildCats() {
  strip.innerHTML = '';
  [['all', 'همه', 'All'], ...CATS].forEach(([k, f, e]) => {
    const b = el('button', 'chip' + (k === cat ? ' on' : ''), L(f, e)); b.dataset.k = k;
    b.onclick = () => { cat = k; store.set('cat', k); strip.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); flip(applyCat); };
    strip.append(b);
  });
}
function applyCat() {
  let n = 0;
  document.querySelectorAll('#cards .card').forEach(c => { const show = cat === 'all' || catOf(byId[c.dataset.id]) === cat; c.hidden = !show; if (show) n++; });
  const old = $('#cards .cat-empty'); if (old) old.remove();
  if (!n && state.ids.length) $('#cards').append(el('div', 'empty cat-empty', L('در این دسته چیزی اضافه نشده. با + اضافه کنید.', 'Nothing here yet. Tap + to add.')));
}
const _render = window.render; window.render = () => flip(() => { _render(); $('#cards').classList.toggle('big', state.ids.length > 40); applyCat(); });
const _lang = window.applyLang; window.applyLang = () => { _lang(); buildCats(); };
buildCats();

/* ---------- add sheet with the 7 categories ---------- */
window.openAdd = () => openSheet(t('add'), sh => {
  const q = el('input', 'inp'); q.type = 'search'; q.placeholder = t('search');
  let c = 'all'; const chips = el('div', 'chips'), list = el('div');
  [['all', 'همه', 'All'], ...CATS].forEach(([k, f, e]) => { const b = el('button', 'chip' + (k === 'all' ? ' on' : ''), L(f, e)); b.onclick = () => { c = k; [...chips.children].forEach(x => x.classList.toggle('on', x === b)); fill(); }; chips.append(b); });
  const ok = a => (c === 'all' || catOf(a) === c);
  const fill = () => {
    const s = q.value.trim().toLowerCase(); list.innerHTML = '';
    ASSETS.filter(a => ok(a) && (!s || (a.en + a.fa + a.sym).toLowerCase().includes(s))).forEach(a => {
      const on = state.ids.includes(a.id), p = state.offline ? null : state.prices[a.id];
      const r = el('div', 'row', `${icon(a)}<div class="nm"><b>${nameOf(a)}</b><span>${a.sym}${p ? ' · ' + fmt(p.p) : ''}</span></div>`);
      const b = el('button', 'tg' + (on ? ' on' : ''), on ? '✓' : '+');
      b.disabled = !state.offline && !p && state.updated > 0 && !on;
      b.onclick = () => { const i = state.ids.indexOf(a.id); if (i < 0) state.ids.push(a.id); else state.ids.splice(i, 1); saveIds(); b.classList.toggle('on', i < 0); b.textContent = i < 0 ? '✓' : '+'; render(); sync(); };
      r.append(b); list.append(r);
    });
    sync();
  };
  // "Add all": gold/active when every item of the current category is added; tapping it then deselects them all
  const all = el('button', 'chip', L('افزودن همه', 'Add all'));
  const addable = () => ASSETS.filter(a => ok(a) && state.prices[a.id]);
  const sync = () => { const w = addable(), on = w.length > 0 && w.every(a => state.ids.includes(a.id)); all.classList.toggle('on', on); all.setAttribute('aria-pressed', on); };
  all.onclick = () => {
    const w = addable();
    if (w.length && w.every(a => state.ids.includes(a.id))) {   // everything is added -> deselect the whole category
      ASSETS.filter(a => ok(a)).forEach(a => { const i = state.ids.indexOf(a.id); if (i >= 0) state.ids.splice(i, 1); });
    } else {
      w.forEach(a => { if (!state.ids.includes(a.id)) state.ids.push(a.id); });
    }
    saveIds(); render(); fill();
  };
  q.oninput = fill; sh.append(q, chips, all, list); fill();
});

/* ---------- pull to refresh (same feel as the browser's) ---------- */
(() => {
  const p = el('div', 'ptr glass', '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>');
  document.body.append(p);
  const app = $('.app'), TH = 74;
  let y0 = 0, pull = 0, on = false, run = false, armed = false;
  const draw = v => {
    p.style.opacity = Math.min(1, v / 36);
    p.style.transform = `translateY(${v - 56}px) rotate(${v * 3.4}deg) scale(${.6 + Math.min(.4, v / 180)})`;
    app.style.transform = `translateY(${v * .22}px)`;
  };
  const settle = (ms = 260) => { p.style.transition = app.style.transition = `transform ${ms}ms ${ease},opacity ${ms}ms`; };
  const reset = () => { settle(); p.style.opacity = 0; p.style.transform = 'translateY(-56px) scale(.5)'; app.style.transform = ''; setTimeout(() => { p.style.transition = app.style.transition = ''; p.classList.remove('spin'); run = false; }, 450); };
  addEventListener('touchstart', e => {
    if (run || scrollY > 0 || e.touches.length > 1 || e.target.closest('.chart') || document.querySelector('.ov, .menu.open')) return;
    y0 = e.touches[0].clientY; on = true; pull = 0; armed = false; p.style.transition = app.style.transition = 'none';
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!on) return;
    const dy = e.touches[0].clientY - y0;
    if (scrollY > 0 || (dy < 0 && !pull)) { on = false; return; }
    pull = 130 * (1 - Math.exp(-Math.max(0, dy) / 190));
    if (e.cancelable) e.preventDefault();
    if (pull >= TH && !armed) { armed = true; navigator.vibrate && navigator.vibrate(8); } else if (pull < TH) armed = false;
    draw(pull);
  }, { passive: false });
  const end = async () => {
    if (!on) return; on = false;
    if (pull < TH) return reset();
    run = true; settle(260); p.style.opacity = 1; p.style.transform = 'translateY(30px) scale(1)'; app.style.transform = 'translateY(14px)'; p.classList.add('spin');
    const t0 = Date.now(); try { await refresh(); } catch { /* shown by the app itself */ }
    await new Promise(r => setTimeout(r, Math.max(0, 600 - (Date.now() - t0))));
    reset();
  };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
})();

/* ---------- converter ---------- */
window.openConverter = () => {
  if (state.offline) return openSheet(t('conv'), sh => sh.append(el('div', 'empty', t('off'))));
  openSheet(t('conv'), sh => {
    const irt = { id: 'irt', sym: 'IRT', name: t('toman'), p: 1 };
    const opts = [irt, ...ASSETS.filter(a => state.prices[a.id]).map(a => ({ id: a.id, sym: a.sym, name: nameOf(a), p: state.prices[a.id].p, a }))];
    const get = id => opts.find(o => o.id === id) || irt, sel = { from: get('usd') === irt ? 'irt' : 'usd', to: 'irt' };
    const ico = o => (o.a ? icon(o.a) : tomanIcon), chev = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    const view = el('div', 'cvx'), pk = el('div', 'pk'); pk.hidden = true;
    const card = (lab, field) => { const c = el('div', 'cvx-c'); c.innerHTML = `<small>${lab}</small><div class="cvx-r"><button type="button" class="cvx-a"></button>${field}</div>`; return c; };
    const c1 = card(L('از', 'From'), '<input class="cvx-in" inputmode="decimal" value="1" aria-label="amount">'), c2 = card(L('به', 'To'), '<output class="cvx-in">—</output>');
    const inp = $('input', c1), out = $('output', c2), b1 = $('.cvx-a', c1), b2 = $('.cvx-a', c2);
    const sw = el('button', 'cvx-sw', '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>'); sw.type = 'button'; sw.setAttribute('aria-label', t('swap'));
    const rate = el('div', 'cvx-rate'), q = el('div', 'cvx-q'), cp = el('button', 'chip', L('کپی نتیجه', 'Copy result'));
    [1, 10, 100, 1000].forEach(n => { const b = el('button', 'chip', nf({ maximumFractionDigits: 0 }).format(n)); b.onclick = () => { inp.value = n; calc(); pop(inp); }; q.append(b); });
    q.append(cp);
    view.append(c1, sw, c2, rate, q); sh.append(view, pk);
    const paint = () => { [[b1, 'from'], [b2, 'to']].forEach(([b, k]) => { const o = get(sel[k]); b.innerHTML = `${ico(o)}<span><b>${o.sym}</b><em>${o.name}</em></span>${chev}`; }); };
    const pop = n => n.animate([{ transform: 'scale(.96)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: spring });
    function calc() {
      const f = get(sel.from), g = get(sel.to), v = parseFloat(toAscii(inp.value)), k = f.p / g.p, r = v * k, a = Math.abs(r);
      out.textContent = isFinite(r) ? nf(a >= 1000 ? { maximumFractionDigits: 0 } : a >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 6 }).format(r) : '—';
      rate.textContent = `1 ${f.sym} = ${nf({ maximumSignificantDigits: 6 }).format(k)} ${g.sym}`;
    }
    inp.addEventListener('input', () => { calc(); out.animate([{ opacity: .55 }, { opacity: 1 }], 220); });
    sw.onclick = () => {
      [sel.from, sel.to] = [sel.to, sel.from]; sw._r = (sw._r || 0) + 180; sw.style.transform = `rotate(${sw._r}deg)`;
      const d = c2.offsetTop - c1.offsetTop; b1.animate([{ transform: `translateY(${d}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: spring }); b2.animate([{ transform: `translateY(${-d}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: spring });
      paint(); calc();
    };
    cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(out.textContent).catch(() => {}); cp.textContent = '✓'; pop(cp); setTimeout(() => (cp.textContent = L('کپی نتیجه', 'Copy result')), 1200); };
    function openPick(k) {   // full-sheet asset picker with search and the 7 categories
      pk.innerHTML = ''; let c = 'all';
      const top = el('div', 'pk-top'), back = el('button', 'icon-btn', '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'), s = el('input', 'inp'); s.type = 'search'; s.placeholder = t('search');
      back.setAttribute('aria-label', t('close')); top.append(back, s);
      const chips = el('div', 'chips'), list = el('div');
      [['all', 'همه', 'All'], ['irt', 'تومان', 'Toman'], ...CATS].forEach(([id, f, e]) => { const b = el('button', 'chip' + (id === 'all' ? ' on' : ''), L(f, e)); b.onclick = () => { c = id; [...chips.children].forEach(x => x.classList.toggle('on', x === b)); fill(); }; chips.append(b); });
      const fill = () => {
        const w = s.value.trim().toLowerCase(); list.innerHTML = '';
        opts.filter(o => (c === 'all' || (c === 'irt' ? o === irt : o.a && catOf(o.a) === c)) && (!w || (o.name + o.sym + (o.a ? o.a.en : '')).toLowerCase().includes(w))).slice(0, 150).forEach(o => {
          const r = el('button', 'row pk-row' + (sel[k] === o.id ? ' cur' : ''), `${ico(o)}<div class="nm"><b>${o.name}</b><span>${o.sym}</span></div>`); r.type = 'button';
          r.onclick = () => { sel[k] = o.id; paint(); calc(); close(); }; list.append(r);
        });
      };
      const close = () => { pk.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: 220, easing: ease }).onfinish = () => { pk.hidden = true; view.hidden = false; view.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: spring }); }; };
      back.onclick = close; s.oninput = fill; pk.append(top, chips, list); fill();
      view.hidden = true; pk.hidden = false; pk.animate([{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: spring });
    }
    b1.onclick = () => openPick('from'); b2.onclick = () => openPick('to');
    paint(); calc();
  });
};

/* ---------- share as image (hold a card) ---------- */
const SZ = { classic: [1080, 700], poster: [1080, 1480], clear: [1080, 1480] };
const loadImg = (src, cors) => new Promise(r => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); setTimeout(r, 4500, null); i.src = src; });
async function prep(a) {
  const iconSrc = a.type === 'fiat' ? loadImg(`https://flagcdn.com/w160/${a.cc}.png`, true) : a.type === 'crypto' ? loadImg(`https://assets.coincap.io/assets/icons/${a.sym.toLowerCase()}@2x.png`, true) : loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSVG(a, true)));
  const [ico, logo, pts] = await Promise.all([iconSrc, loadImg('icon.png'), Promise.race([prefetch(a, '1D').catch(() => []), new Promise(r => setTimeout(r, 2500, []))]), Promise.all([document.fonts.load('600 40px Vazirmatn'), document.fonts.load('600 40px Outfit')]).catch(() => {})]);
  return { ico, logo, pts: pts && pts.length > 1 ? pts : (state.snaps[a.id] || []) };
}
function drawShare(a, sty, d, k = 1) {
  const rtl = state.lang === 'fa', [W, H] = SZ[sty], p = state.prices[a.id] || { p: 0, ch: 0 };
  const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k;
  const x = cv.getContext('2d'); x.scale(k, k); x.direction = rtl ? 'rtl' : 'ltr';
  const cs = getComputedStyle(document.documentElement), col = (p.ch < 0 ? cs.getPropertyValue('--down') : cs.getPropertyValue('--up')).trim() || '#e8746f';
  const F = (w, s) => `${w} ${s}px Vazirmatn,Outfit,system-ui,sans-serif`, X = v => (rtl ? v : W - v), AL = s => (rtl ? s : s === 'left' ? 'right' : s === 'right' ? 'left' : s);
  const T = (s, v, y, font, color, al = 'left') => { x.font = font; x.fillStyle = color; x.textAlign = AL(al); x.fillText(s, X(v), y); };
  const fit = (s, w, max, mw) => { let z = max; x.font = F(w, z); while (x.measureText(s).width > mw && z > 24) { z -= 4; x.font = F(w, z); } return F(w, z); };
  const pct = p.p - p.ch ? p.ch / (p.p - p.ch) * 100 : 0, chg = `${chgText(p.ch)}  |  ${nf({ maximumFractionDigits: 2, signDisplay: 'exceptZero' }).format(pct)}%`;
  const ys = d.pts.map(q => q[1]), hi = isFinite(p.h) ? p.h : Math.max(...ys, p.p), lo = isFinite(p.l) ? p.l : Math.min(...ys, p.p);
  const drawIco = (cx, cy, r) => {
    x.save();
    if (a.type === 'fiat' || a.type === 'crypto') { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); }
    if (d.ico) x.drawImage(d.ico, cx - r, cy - r, 2 * r, 2 * r);
    else { x.fillStyle = a.color || '#555'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.fillStyle = '#fff'; x.font = F(700, r * .7); x.textAlign = 'center'; x.fillText(a.sym.slice(0, 3), cx, cy + r * .25); }
    x.restore();
  };
  const brand = y => { const s = 52, bx = rtl ? 960 - s : X(960); if (d.logo) { x.save(); x.beginPath(); x.roundRect(bx, y - 40, s, s, 14); x.clip(); x.drawImage(d.logo, bx, y - 40, s, s); x.restore(); } T(L('ایران ارز', 'IR Currency'), 960 - 68, y, F(600, 40), '#fff', 'right'); T(stampText(state.updated), 120, y, F(400, 32), '#8e8e93', 'left'); };
  const line = (x0, y0, x1, y1) => {
    const s = d.pts; x.save(); x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 28;
    x.beginPath();
    if (s.length < 2) { x.moveTo(x0, (y0 + y1) / 2); x.lineTo(x1, (y0 + y1) / 2); } else {
      const mn = Math.min(...s.map(q => q[1])), mx = Math.max(...s.map(q => q[1])), t0 = s[0][0], t1 = s[s.length - 1][0];
      const P = s.map(q => [x0 + (q[0] - t0) / (t1 - t0 || 1) * (x1 - x0), y1 - (q[1] - mn) / (mx - mn || 1) * (y1 - y0)]);
      x.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) x.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); x.lineTo(...P[P.length - 1]);
    }
    x.stroke(); x.restore();
  };
  if (sty === 'classic') {
    x.fillStyle = '#1c1c1e'; x.beginPath(); x.roundRect(60, 50, 960, 600, 76); x.fill();
    drawIco(X(190), 175, 64); T(nameOf(a), 960, 160, F(600, 54), '#fff', 'right'); T(a.sym, 960, 215, F(500, 36), '#8e8e93', 'right');
    const c = compact(p.p); T(chg, 120, 345, F(600, 42), col); T(c.n + (c.u ? ' ' + c.u : ''), 120, 480, fit(c.n + (c.u ? ' ' + c.u : ''), 700, 150, 820), '#fff'); brand(600);
  } else if (sty === 'poster') {
    const g = x.createLinearGradient(0, 50, 0, 1430); g.addColorStop(0, '#242427'); g.addColorStop(1, '#161618');
    x.fillStyle = g; x.beginPath(); x.roundRect(60, 50, 960, 1380, 84); x.fill();
    drawIco(X(190), 200, 80); T(nameOf(a), 960, 190, F(600, 64), '#fff', 'right'); T(a.sym, 960, 255, F(500, 42), '#8e8e93', 'right');
    const s = fmt(p.p); T(s, 120, 560, fit(s, 700, 200, 840), '#fff'); T(chg, 120, 650, F(600, 46), col);
    T(`${t('hi')}: ${fmt(hi)}   ${t('lo')}: ${fmt(lo)}`, 120, 725, F(400, 38), '#6f6f75'); line(120, 800, 960, 1230); brand(1370);
  } else {
    T(a.sym, 120, 290, fit(a.sym, 700, 240, 840), '#fff'); T(nameOf(a), 120, 370, F(500, 54), col);
    const s = fmt(p.p); T(s, 120, 560, fit(s, 700, 160, 840), '#fff'); T(chg, 120, 640, F(600, 46), col);
    line(110, 760, 970, 1120);
    [[960, 'right', L('بازه', 'Range'), L('روز', '1D')], [540, 'center', L('کف', 'Low'), fmt(lo)], [120, 'left', L('سقف', 'High'), fmt(hi)]].forEach(([px, al, lab, v]) => { T(lab, px, 1230, F(500, 36), '#8e8e93', al); T(v, px, 1290, F(700, 44), '#fff', al); });
    brand(1400);
  }
  return cv;
}
function openShare(card, a) {
  if (state.offline || $('.sh-ov')) return;
  const STY = [['classic', 'کلاسیک', 'Classic'], ['poster', 'پوستر', 'Poster'], ['clear', 'شفاف', 'Clear']];
  let cur = store.get('shsty', 'classic'), data = null, t0 = Date.now();
  const ov = el('div', 'ov sh-ov'), w = el('section', 'sh-wrap');
  w.innerHTML = `<header class="sh-h"><button class="icon-btn glass sh-x" aria-label="${t('close')}">${XSVG}</button><h2>${L('اشتراک‌گذاری', 'Share')}</h2><span></span></header><div class="sh-stage"><div class="sh-load"></div></div><div class="sh-th"><i class="sh-sel"></i></div><div class="sh-act"><button type="button" class="sh-b glass" data-k="save">${L('ذخیره در گالری', 'Save to gallery')}</button><button type="button" class="sh-b pri" data-k="share">${L('اشتراک‌گذاری', 'Share')}</button></div>`;
  ov.append(w); document.body.append(ov);
  const stage = $('.sh-stage', w), ths = $('.sh-th', w), sel = $('.sh-sel', w), hOf = k => Math.min(stage.clientWidth * SZ[k][1] / SZ[k][0], innerHeight * .56);
  stage.style.height = hOf(cur) + 'px';
  requestAnimationFrame(() => {
    ov.classList.add('in');
    const f = card.getBoundingClientRect(), to = stage.getBoundingClientRect(), s = Math.min(f.width / to.width, f.height / to.height);
    if (!still()) {
      stage.animate([{ transform: `translate(${f.left + f.width / 2 - to.left - to.width / 2}px,${f.top + f.height / 2 - to.top - to.height / 2}px) scale(${s})`, opacity: .4, borderRadius: '70px' }, { transform: 'none', opacity: 1, borderRadius: '30px' }], { duration: 380, easing: spring });
      [$('.sh-h', w), ths, $('.sh-act', w)].forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(46px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 60 + i * 40, easing: spring, fill: 'backwards' }));
    }
  });
  let closing = false;
  const close = () => {
    if (closing) return; closing = true; document.removeEventListener('keydown', esc); ov.classList.remove('in');
    const f = (document.querySelector(`.card[data-id="${a.id}"]`) || card).getBoundingClientRect(), to = stage.getBoundingClientRect(), s = Math.min(f.width / to.width, f.height / to.height);
    stage.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${f.left + f.width / 2 - to.left - to.width / 2}px,${f.top + f.height / 2 - to.top - to.height / 2}px) scale(${s})`, opacity: 0 }], { duration: 260, easing: ease, fill: 'forwards' });
    [$('.sh-h', w), ths, $('.sh-act', w)].forEach(n => n.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(40px)' }], { duration: 200, fill: 'forwards' }));
    setTimeout(() => ov.remove(), 460);
  };
  const esc = e => e.key === 'Escape' && close(); document.addEventListener('keydown', esc);
  $('.sh-x', w).onclick = close; ov.onclick = e => { if (e.target === ov && Date.now() - t0 > 700) close(); };
  const moveSel = b => { sel.style.width = b.offsetWidth + 'px'; sel.style.transform = `translateX(${b.offsetLeft}px)`; };
  function show(k, first) {
    const old = $('.sh-cv', stage), cv = drawShare(a, k, data, 1); cv.className = 'sh-cv'; stage.append(cv);
    const h0 = stage.offsetHeight, h1 = hOf(k); stage.style.height = h1 + 'px';
    if (still()) { if (old) old.remove(); return; }
    if (first) cv.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: ease });
    else {
      stage.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 320, easing: ease });
      cv.animate([{ opacity: 0, transform: 'scale(.9)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 320, easing: spring });
      if (old) old.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.07)', filter: 'blur(12px)' }], { duration: 190, fill: 'forwards' }).onfinish = () => old.remove();
    }
    if (old && first) old.remove();
  }
  prep(a).then(d => {
    if (closing) return; data = d; $('.sh-load', stage).remove();
    STY.forEach(([k, f, e]) => {
      const b = el('button', 'th' + (k === cur ? ' on' : ''), `<span class="thb"><img alt="" src="${drawShare(a, k, d, .2).toDataURL()}"></span><em>${L(f, e)}</em>`); b.type = 'button';
      b.onclick = () => { if (cur === k) return; cur = k; store.set('shsty', k); ths.querySelectorAll('.th').forEach(n => n.classList.toggle('on', n === b)); moveSel(b); show(k); };
      ths.append(b);
    });
    requestAnimationFrame(() => { const b = $('.th.on', ths); sel.style.transition = 'none'; moveSel(b); requestAnimationFrame(() => (sel.style.transition = '')); });
    show(cur, true);
  });
  async function blob() { try { return await new Promise((r, j) => drawShare(a, cur, data).toBlob(b => (b ? r(b) : j()), 'image/png')); } catch { return new Promise(r => drawShare(a, cur, { ...data, ico: null, logo: null }).toBlob(r, 'image/png')); } }
  w.querySelectorAll('.sh-b').forEach(b => b.onclick = async () => {
    if (!data) return;
    const bl = await blob(), name = `${a.sym}-${cur}.png`, file = new File([bl], name, { type: 'image/png' });
    b.animate([{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 260, easing: spring });
    if (b.dataset.k === 'share' && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: `${nameOf(a)} · ${t('title')}` }); } catch { /* cancelled */ } return; }
    const u = URL.createObjectURL(bl), l = el('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    const old = b.textContent; b.textContent = '✓'; setTimeout(() => (b.textContent = old), 1200);
  });
}
const cards = $('#cards'); let tm = 0, sx = 0, sy = 0, hold = 0;
const cancel = () => { clearTimeout(tm); document.querySelectorAll('.card.holding').forEach(c => c.classList.remove('holding')); };
cards.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card'); if (!c || e.target.closest('.chart,.tip') || state.offline) return;
  sx = e.clientX; sy = e.clientY; c.classList.add('holding');
  tm = setTimeout(() => { hold = Date.now(); c.classList.remove('holding'); navigator.vibrate && navigator.vibrate(14); openShare(c, byId[c.dataset.id]); }, 400);
});
cards.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cards.addEventListener(n, cancel));
cards.addEventListener('click', e => { if (Date.now() - hold < 900) { e.stopPropagation(); e.preventDefault(); } }, true);
cards.addEventListener('contextmenu', e => e.preventDefault());
/* ---------- charts: the asset's own chart; a close relative's (scaled to this price) when it has none; never "unavailable" ---------- */
const _gs = window.getSeries, MEME = /^(doge|shib|pepe|bonk|floki|wif|not|pengu|trump|neiro|turbo|meme|dogs|hmstr|cati|pnut)$/;
const kin = a => (a.calc ? [a.calc[0]] : a.type === 'fiat' ? ['usd'] : a.type === 'crypto' ? [a.id === 'usdc' ? 'usdt' : MEME.test(a.id) ? 'doge' : 'eth', 'btc']
  : a.type === 'oil' ? ['brent', 'wti', 'opec'] : COIN.includes(a.id) ? ['sekee', 'geram18'] : OZ.includes(a.id) ? ['ons', 'xag', 'silver'] : a.v === 'silver' ? ['silver', 'xag', 'ons'] : ['geram24', 'geram18', 'sekee']);
const own = async (a, r) => (a.calc ? (await own(byId[a.calc[0]], r)).map(([t, v]) => [t, v * a.calc[1]]) : _gs(a, r));
window.getSeries = async (a, r) => {
  const span = RANGE_DAYS[r] * 864e5, good = p => p && p.length >= (r === '1D' ? 2 : 4) && (r === '1D' || p[p.length - 1][0] - p[0][0] >= span * .5), pr = state.prices[a.id] || {}, cur = pr.p;
  let p = null; try { p = await own(a, r); } catch { /* use a relative */ }
  if (good(p)) return p;
  for (const id of kin(a)) {
    if (id === a.id || !byId[id]) continue;
    try { const q = await own(byId[id], r), last = q.length && q[q.length - 1][1]; if (good(q) && cur > 0 && last > 0) { const m = cur / last; return q.map(([t, v]) => [t, v * m]); } } catch { /* next relative */ }
  }
  const now = Date.now();
  return cur > 0 ? [[now - span, r === '1D' && pr.ch ? cur - pr.ch : cur], [now, cur]] : p || [];
};
})();
