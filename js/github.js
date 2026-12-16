'use strict';
/* ================= GitHub Pages build =================
   Prices, stock, promotions, delivery fees and contacts come from data/shop.json (edit it on GitHub).
   Staff, accounts and riders sign in here with sample data kept on each device. */
const GH = (() => { const host = location.hostname, seg = location.pathname.split('/').filter(Boolean)[0] || 'gasfika'; return { owner: host.endsWith('.github.io') ? host.split('.')[0] : 'Reina-Ongalo', repo: host.endsWith('.github.io') ? seg : 'gasfika' }; })();
const GH_REPO = `https://github.com/${GH.owner}/${GH.repo}`;

/* repair sign-in details saved by an earlier version of this page */
(function () { let ch = false; for (const r of SHOP.riders) { const d = DEFAULT_SHOP.riders.find(x => x.id === r.id); if (d && d.pin && !r.pin && !r.sha && !r.salt) { r.pin = d.pin; ch = true; } }
  for (const k of ['passHash', 'accHash', 'recHash']) if (!S()[k] && DEFAULT_SHOP.settings[k]) { S()[k] = DEFAULT_SHOP.settings[k]; ch = true; }
  if (SHOP.staff) for (const s of SHOP.staff) if (!s.sha && !s.salt) { s.sha = s.role === 'admin' ? S().passHash : S().accHash; s.mustChange = true; ch = true; }
  if (ch) saveShop(); })();

/* catalogue from data/shop.json */
(async () => { try { const r = await fetch('data/shop.json?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const d = await r.json();
  for (const k of ['products', 'accessories', 'promos', 'zones']) if (Array.isArray(d[k]) || (d[k] && typeof d[k] === 'object')) SHOP[k] = d[k];
  if (d.settings) Object.assign(SHOP.settings, d.settings); try { store.set('gf_shop', SHOP); } catch {}
  renderPromoBar?.(); renderHours?.(); const h = (location.hash.slice(1) || 'home').split('?')[0]; if (!['order', 'signup', 'sell', 'admin', 'accounts', 'rider'].includes(h) && RENDER[h]) RENDER[h](); else if (h === 'order') { segs?.(); summary?.(); } applyLang?.(); } catch (e) { console.warn('Could not load data/shop.json', e); } })();

/* ---------- 1. offline ---------- */
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
function offlineBar() { let b = $('offline-bar'); if (navigator.onLine) { b?.remove(); return; } if (!b) { b = el('div', 'You are offline. Prices shown are the last ones this phone saw. Orders send when you are back online.', 'offline-bar'); b.id = 'offline-bar'; document.body.prepend(b); } }
addEventListener('online', offlineBar); addEventListener('offline', offlineBar); setTimeout(offlineBar, 500);

/* ---------- 2. notice banner from data/notice.json ---------- */
(async () => { try { const n = await fetch('data/notice.json?v=' + Date.now(), { cache: 'no-store' }).then(r => r.json()); if (!n.active || !n.message || (n.until && today() > n.until)) return;
  const b = el('div', '', 'notice-bar'); b.append(el('span', String(n.message).slice(0, 220)), btn('×', 'notice-x', () => { b.remove(); try { sessionStorage.setItem('gf_notice', n.message); } catch {} })); b.lastChild.setAttribute('aria-label', 'Close');
  try { if (sessionStorage.getItem('gf_notice') === n.message) return; } catch {} document.body.prepend(b); } catch {} })();

/* ---------- 3. price history ---------- */
async function priceHistoryGH() { const key = 'gf_ph_' + GH.owner; try { const c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < 3 * 36e5) return c.v; } catch {}
  let commits = []; try { commits = await fetch(`https://api.github.com/repos/${GH.owner}/${GH.repo}/commits?path=data/shop.json&per_page=12`).then(r => r.ok ? r.json() : []); } catch { return []; }
  const pts = []; for (const c of commits.slice(0, 12)) { try { const s = await fetch(`https://raw.githubusercontent.com/${GH.owner}/${GH.repo}/${c.sha}/data/shop.json`).then(r => r.json()); pts.push({ d: c.commit.committer.date.slice(0, 10), p: Object.fromEntries(s.products.map(p => [p.sku, p.price])) }); } catch {} }
  try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), v: pts })); } catch {} return pts; }
async function priceChangesCard() { const c = el('div', '', 'card pad ph-card'); c.append(el('span', 'Price changes', 'eyebrow'), el('h3', '6 kg refill prices over time'), el('p', 'How refill prices have moved over the last few months.', 'small'));
  const box = el('div', '', 'ph-chart'); c.append(box); box.append(el('p', 'Loading…', 'small'));
  try { const gh = await priceHistoryGH(), skus = ['kgas-6', 'pro-6', 'total-6', 'afri-6'], series = {};
    for (const sku of skus) { const m = new Map((SHOP.priceHistory?.[sku] || []).map(([d, v]) => [d, v])); for (const x of gh) if (x.p[sku]) m.set(x.d, x.p[sku]); const now = P(sku)?.price; if (now) m.set(today(), now); series[sku] = [...m].sort((a, b) => a[0].localeCompare(b[0])); }
    box.replaceChildren(); const all = Object.values(series).flat(), xs = [...new Set(all.map(a => a[0]))].sort(), vs = all.map(a => a[1]); if (xs.length < 2) { box.append(el('p', 'No changes recorded yet.', 'small')); return c; }
    const W = 640, H = 220, L = 46, R = 12, T = 12, B = 28, mn = Math.min(...vs) - 50, mx = Math.max(...vs) + 50, x = d => L + (W - L - R) * (xs.indexOf(d) / (xs.length - 1)), y = v => T + (H - T - B) * (1 - (v - mn) / (mx - mn));
    const NS2 = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS2, 'svg'); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.classList.add('ph-svg');
    const mk = (t, a) => { const e = document.createElementNS(NS2, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); sv.append(e); return e; };
    for (let i = 0; i <= 3; i++) { const v = mn + (mx - mn) * i / 3, yy = y(v); mk('line', { x1: L, x2: W - R, y1: yy, y2: yy, stroke: '#e8e1d5' }); mk('text', { x: L - 6, y: yy + 4, 'text-anchor': 'end', class: 'ph-t' }).textContent = Math.round(v / 10) * 10; }
    [xs[0], xs[xs.length - 1]].forEach((d, i) => { mk('text', { x: x(d), y: H - 8, 'text-anchor': i ? 'end' : 'start', class: 'ph-t' }).textContent = new Date(d + 'T12:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }); });
    const leg = el('div', '', 'ph-leg'); for (const sku of skus) { const s = series[sku]; if (!s.length) continue; const col = BRAND_COLOR[P(sku).brand] || '#555', d = s.map(([dd, v], i) => (i ? 'L' : 'M') + x(dd).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
      const pth = mk('path', { d, fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-linejoin': 'round', class: 'ph-line' }); const len = 2000; pth.style.strokeDasharray = len; pth.style.strokeDashoffset = len; requestAnimationFrame(() => requestAnimationFrame(() => { pth.style.strokeDashoffset = 0; }));
      const i2 = el('span'); i2.append(el('i'), document.createTextNode(`${P(sku).brand} ${money(s[s.length - 1][1])}`)); i2.firstChild.style.background = col; leg.append(i2); }
    box.append(sv, leg); } catch { box.replaceChildren(el('p', 'Price history could not load right now.', 'small')); }
  return c; }
const _ghOffers = RENDER.offers; RENDER.offers = () => { _ghOffers(); $('ph-wrap')?.remove(); const w = el('div'); w.id = 'ph-wrap'; w.style.marginTop = '16px'; $('pw-box').after(w); priceChangesCard().then(c => w.append(c)); };

/* ---------- 4. news posts from data/posts ---------- */
const POSTS = { list: null };
async function postsIndex() { if (POSTS.list) return POSTS.list; try { POSTS.list = (await fetch('data/posts.json?v=' + Date.now(), { cache: 'no-store' }).then(r => r.json())).posts || []; } catch { POSTS.list = []; } return POSTS.list; }
function mdToNodes(md) { const out = [], lines = String(md).replace(/\r/g, '').split('\n'); let list = null, para = [];
  const inline = (t, node) => { const parts = t.split(/(\*\*[^*]+\*\*)/g); for (const p of parts) { if (/^\*\*[^*]+\*\*$/.test(p)) node.append(el('strong', p.slice(2, -2))); else if (p) node.append(document.createTextNode(p)); } return node; };
  const endPara = () => { if (para.length) { out.push(inline(para.join(' '), el('p'))); para = []; } }, endList = () => { if (list) { out.push(list); list = null; } };
  for (const ln of lines) { const t = ln.trim(); if (!t) { endPara(); endList(); continue; }
    let m; if ((m = /^(#{1,3})\s+(.*)$/.exec(t))) { endPara(); endList(); if (m[1].length > 1) out.push(el(m[1].length === 2 ? 'h2' : 'h3', m[2])); continue; }
    if ((m = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(t))) { endPara(); const ord = /^\d/.test(t); if (!list || (list.tagName === 'OL') !== ord) { endList(); list = el(ord ? 'ol' : 'ul'); } list.append(inline(m[1], el('li'))); continue; }
    endList(); para.push(t); }
  endPara(); endList(); return out; }
(function addNews() { const home = $('home'); if (!home) return; for (const id of ['news', 'post']) { const s = document.createElement('section'); s.id = id; s.className = 'page'; s.dataset.page = ''; s.hidden = true; s.append(el('div', '', 'wrap news-wrap')); home.parentElement.append(s); }
  TITLES.news = 'Safety tips and news'; const util = document.querySelector('.topbar .util'); if (util) { const a = link('Tips and news', '#news', ''); a.dataset.sw = 'Habari'; const help = util.querySelector('a[href="#help"]'); help ? help.after(a) : util.prepend(a); }
  const fl = document.querySelector('footer a[href="#help"]')?.closest('ul'); if (fl) { const li = el('li'); li.append(link('Safety tips and news', '#news', '')); fl.append(li); } })();
RENDER.news = async () => { const w = $('news').firstChild; w.replaceChildren(el('span', 'GasFika', 'eyebrow'), el('h1', 'Safety tips and news')); const g = el('div', '', 'news-grid'); w.append(g);
  for (const p of await postsIndex()) { const a = link('', '#post-' + p.slug, 'card pad news-card'); a.append(el('span', new Date(p.date + 'T12:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' }), 'small'), el('h3', p.title), el('p', p.summary, 'muted'), el('span', 'Read →', 'news-more')); g.append(a); }
  if (!g.children.length) g.append(el('p', 'No posts yet.', 'muted')); };
RENDER.post = async () => { const slug = (location.hash.match(/^#post-([a-z0-9-]+)$/) || [])[1], w = $('post').firstChild; w.replaceChildren(link('← All posts', '#news', 'small'));
  const p = (await postsIndex()).find(x => x.slug === slug); if (!p) { w.append(el('h1', 'Post not found')); return; } document.title = p.title + ' | GasFika';
  const art = el('article', '', 'post-body'); art.append(el('span', new Date(p.date + 'T12:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' }), 'eyebrow'), el('h1', p.title)); w.append(art);
  try { const md = await fetch(`data/posts/${slug}.md`).then(r => r.ok ? r.text() : Promise.reject()); art.append(...mdToNodes(md.replace(/^#\s+.*\n/, ''))); } catch { art.append(el('p', 'This post could not load right now.', 'muted')); }
  art.append(link('Order gas →', '#order', 'btn')); };
const _ghRoute = route; route = function (k) { const h = location.hash.slice(1); if (!/^post-[a-z0-9-]+$/.test(h)) return _ghRoute(k);
  $$('[data-page]').forEach(s => { s.hidden = s.id !== 'post'; }); document.body.classList.remove('is-admin', 'is-rider', 'is-acc'); $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === 'news')); $('links').classList.remove('open'); if (!k) window.scrollTo(0, 0); RENDER.post(); };

/* ---------- 7. visitor counts (GoatCounter, no cookies) ---------- */
(function () { const code = ((window.GF_CONFIG || {}).goatcounter || '').trim(); if (!/^[a-z0-9-]{2,40}$/i.test(code)) return; window.goatcounter = { no_onload: true };
  const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = `https://${code}.goatcounter.com/count`; document.head.append(s);
  const hit = () => { if (/^#(admin|accounts|rider)/.test(location.hash)) return; window.goatcounter?.count?.({ path: location.pathname + (location.hash || '#home'), title: document.title }); };
  s.onload = hit; addEventListener('hashchange', () => setTimeout(hit, 300)); })();

/* Security tab: records stay on each device on the GitHub site */
window.syncCard = function () { const c = el('div', '', 'card pad sync-card'); c.append(el('span', 'Records', 'eyebrow'), el('h3', 'Records are kept on this device'), el('p', 'On the GitHub site, orders, riders, cash and stock are saved on each phone or computer and are not shared between devices. Use Backups below to move them.', 'small')); return c; };

/* ---------- 11. report a website problem ---------- */
const _ghDash = ADM.dash; ADM.dash = (b, a) => { _ghDash(b, a); a.append(link('Report a website problem ↗', `${GH_REPO}/issues/new/choose`, 'btn ghost sm', true)); };
