'use strict';
/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const $$ = sel => [...document.querySelectorAll(sel)];
const money = n => 'KSh ' + Math.round(Number(n) || 0).toLocaleString('en-KE');
function el(tag, txt = '', cls = '') { const e = document.createElement(tag); if (txt !== '' && txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
const opt = (v, t) => { const o = el('option', t); o.value = v; return o; };
function line(a, b, cls = '') { const d = el('div', '', 'line ' + cls); d.append(el('span', a), el('strong', b)); return d; }
function lab(t, input, cls = '') { const l = el('label', t, cls); l.append(input); return l; }
function inp(type = 'text', attrs = {}) { const i = el('input'); i.type = type; for (const k in attrs) i[k] = attrs[k]; return i; }
function btn(t, cls = 'btn', fn) { const b = el('button', t, cls); b.type = 'button'; if (fn) b.onclick = fn; return b; }
function link(t, href, cls = 'btn', ext) { const a = el('a', t, cls); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } return a; }
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const pad = n => String(n).padStart(2, '0');
const dayKey = d => { const x = new Date(d); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
const today = () => dayKey(Date.now());
const D = s => new Date(s + 'T12:00');
const daysBetween = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const fmtDate = s => new Date(s).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' });
const fmtDay = s => new Date(s).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' });
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join('');
const pin4 = () => String(1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 9000);
const normPhone = p => { const d = String(p || '').replace(/\D/g, ''); if (/^0[17]\d{8}$/.test(d)) return d; if (/^254[17]\d{8}$/.test(d)) return '0' + d.slice(3); if (/^[17]\d{8}$/.test(d)) return '0' + d; return null; };
const showPhone = p => String(p).replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

/* ---------- shop config (admin-editable, kept on this device) ---------- */
let SHOP = (() => {
  const saved = store.get('gf_shop', null);
  const base = structuredClone(DEFAULT_SHOP);
  if (!saved) return base;
  return { ...base, ...saved, settings: { ...base.settings, ...(saved.settings || {}) } };
})();
/* WhatsApp number corrected (old one had an extra digit) */
function fixWaNumber() { const s = SHOP.settings; if (s.wa === '2541116992961' || s.waShow === '0111 699 2961') { s.wa = '254743353554'; s.waShow = '0743 353 554'; s.callShow = '0743 353 554'; saveShop(); return true; } return false; }
if (!SHOP.settings.v13) { SHOP.settings.emergencyMins = 20; SHOP.settings.v13 = true; }
if (!SHOP.settings.v16) { for (const id of ['cooker2', 'lighter']) { const d = DEFAULT_SHOP.accessories.find(x => x.id === id), a = SHOP.accessories.find(x => x.id === id); if (a && d && !a.photo) Object.assign(a, { photo: d.photo, name: d.name, note: d.note }); } SHOP.settings.v16 = true; try { localStorage.setItem('gf_shop', JSON.stringify(SHOP)); } catch {} }
if (!SHOP.settings.v15) { for (const d of DEFAULT_SHOP.accessories) { const a = SHOP.accessories.find(x => x.id === d.id); if (!a) SHOP.accessories.splice(DEFAULT_SHOP.accessories.indexOf(d), 0, structuredClone(d)); else if (!a.photo) { a.photo = d.photo; a.name = d.name; a.note = d.note; } } SHOP.settings.v15 = true; try { localStorage.setItem('gf_shop', JSON.stringify(SHOP)); } catch {} }
const saveShop = () => { store.set('gf_shop', SHOP); if (typeof syncKick === 'function') syncKick(); };
fixWaNumber();
const nbo = () => new Date(Date.now() + (180 + new Date().getTimezoneOffset()) * 6e4);
const S = () => SHOP.settings;
const P = sku => SHOP.products.find(p => p.sku === sku);
const brands = () => [...new Set(SHOP.products.map(p => p.brand))];
const kindName = k => ({ refill: 'Refill', new: 'New cylinder + gas', business: 'Business refill' })[k] || k;
const label = p => `${p.brand} ${p.size} · ${kindName(p.kind).toLowerCase()}`;
const waLink = t => 'https://wa.me/' + S().wa + '?text=' + encodeURIComponent(t);
function zoneOpts(sel, withFee = true) { const v = sel.value; sel.replaceChildren(...Object.entries(SHOP.zones).map(([z, f]) => opt(z, withFee ? `${z} · ${money(f)}` : z))); if (SHOP.zones[v] != null) sel.value = v; }

/* ---------- pictures ---------- */
const NS = 'http://www.w3.org/2000/svg';
function cylSVG(brand, size) {
  const big = size === '50 kg', tall = size !== '6 kg', c = BRAND_COLOR[brand] || '#777';
  const w = big ? 80 : tall ? 86 : 96, h = big ? 190 : tall ? 150 : 112, W = 120, H = h + 44, x = (W - w) / 2, top = 30, gid = 'g' + rid(5);
  const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', `${brand} ${size} cylinder`);
  const mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); sv.append(e); return e; };
  const defs = document.createElementNS(NS, 'defs'); defs.innerHTML = `<linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".3" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>`; sv.append(defs);
  mk('ellipse', { cx: W / 2, cy: H - 4, rx: w / 2 + 6, ry: 4, fill: '#000', opacity: .15 });
  mk('rect', { x: x + 6, y: H - 16, width: w - 12, height: 12, rx: 3, fill: c });
  mk('rect', { x, y: top, width: w, height: h, rx: tall ? 22 : 30, fill: c });
  mk('rect', { x, y: top + h * .42, width: w, height: h * .16, fill: '#fff', opacity: .92 });
  mk('text', { x: W / 2, y: top + h * .52 + 4, 'text-anchor': 'middle', 'font-family': 'Plus Jakarta Sans,sans-serif', 'font-weight': 800, 'font-size': brand.length > 8 ? 11 : 14, fill: c }).textContent = brand.toUpperCase();
  mk('rect', { x, y: top, width: w, height: h, rx: tall ? 22 : 30, fill: `url(#${gid})` });
  mk('path', { d: `M${W / 2 - 24} ${top + 6}V${top - 14}Q${W / 2 - 24} ${top - 22} ${W / 2 - 16} ${top - 22}H${W / 2 + 16}Q${W / 2 + 24} ${top - 22} ${W / 2 + 24} ${top - 14}V${top + 6}`, fill: 'none', stroke: c, 'stroke-width': 7 });
  mk('text', { x: W / 2, y: top + h * .85, 'text-anchor': 'middle', 'font-family': 'Plus Jakarta Sans,sans-serif', 'font-weight': 700, 'font-size': 12, fill: '#fff' }).textContent = size;
  return sv;
}
function cylImg(brand, size) {
  const k = PHOTO_KEY[brand], n = parseInt(size);
  if (!k || (n !== 6 && n !== 13)) return cylSVG(brand, size);
  const i = el('img'); i.src = `img/p-${k}-${n}.jpg`; i.alt = `${brand} ${size} cylinder`; i.loading = 'lazy'; return i;
}
function accImg(a) {
  if (a.photo && (a.photo.startsWith('data:image/') || /^img\/[\w.-]+$/.test(a.photo))) { const i = el('img'); i.src = a.photo; i.alt = a.name; i.loading = 'lazy'; return i; }
  const w = el('div', '', 'acc-ico'); w.innerHTML = ACC_ICON[a.icon] || ACC_ICON.box; return w; /* own static artwork */
}

/* ---------- language (English / Kiswahili) ---------- */
let LANG = store.get('gf_lang', 'en');
const T = (en, sw) => LANG === 'sw' && sw ? sw : en;
function applyLang() {
  document.documentElement.lang = LANG === 'sw' ? 'sw' : 'en';
  for (const e of $$('[data-sw]')) { if (!e.dataset.en) e.dataset.en = e.textContent; e.textContent = LANG === 'sw' ? e.dataset.sw : e.dataset.en; }
  for (const e of $$('[data-sw-ph]')) { if (!e.dataset.enPh) e.dataset.enPh = e.placeholder; e.placeholder = LANG === 'sw' ? e.dataset.swPh : e.dataset.enPh; }
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
}
function setLang(l) { LANG = l; store.set('gf_lang', l); applyLang(); route(true); }

/* WhatsApp number with the WhatsApp logo */
function waNum(num) { const s = el('span', '', 'wa-num'), i = el('img'); i.src = 'img/whatsapp.png'; i.alt = 'WhatsApp'; s.append(i, document.createTextNode(num || S().waShow)); return s; }
/* ---------- toast ---------- */
function toast(t) { const x = $('toast'); x.textContent = t; x.hidden = false; clearTimeout(x._t); x._t = setTimeout(() => x.hidden = true, 2600); }

/* ---------- router ---------- */
const RENDER = {};
const TITLES = { accounts: 'Accounts', rider: 'Rider', chama: 'Gas Chama', help: 'Customer service', home: 'GasFika | Cooking gas delivered in Juja', order: 'Order gas', accessories: 'Accessories', offers: 'Offers', 'pole-pole': 'Lipa Pole Pole', business: 'For hotels and businesses', 'my-gas': 'My gas', track: 'My orders', signup: 'My account', areas: 'Delivery and safety', sent: 'Send your order', admin: 'Admin' };
function route(keepScroll) {
  const pages = $$('[data-page]').map(s => s.id);
  let id = location.hash.slice(1) || 'home';
  if (id.startsWith('q-')) { qrRoute(id.slice(2)); return; }
  if (typeof staffRoute === 'function' && staffRoute() !== 'admin') { if (id === staffRoute()) id = 'admin'; else if (id === 'admin') id = 'home'; }
  if (!pages.includes(id)) id = 'home';
  if (id === 'sent' && !window.LAST_ORDER) id = 'order';
  for (const p of pages) $(p).hidden = p !== id;
  document.body.classList.toggle('is-admin', id === 'admin'); document.body.classList.toggle('is-rider', id === 'rider'); document.body.classList.toggle('is-acc', id === 'accounts'); $$('.staff-menu').forEach(d => d.open = false);
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === id));
  $('links').classList.remove('open'); $('menu-btn').setAttribute('aria-expanded', 'false');
  if (!keepScroll) window.scrollTo(0, 0);
  document.title = id === 'home' ? TITLES.home : (TITLES[id] || 'GasFika') + ' | GasFika';
  RENDER[id]?.();
  reveal(); if (typeof animateIn === 'function') animateIn($(id));
}
addEventListener('hashchange', () => route());

/* ---------- reveal on scroll ---------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
function reveal() { for (const e of $$('.rv:not(.in)')) io ? io.observe(e) : e.classList.add('in'); }

/* ---------- libraries on demand + file saving ---------- */
const LIBS = { pdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', qr: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js' };
const _loaded = {};
function loadScript(key) { return _loaded[key] || (_loaded[key] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIBS[key]; s.onload = ok; s.onerror = () => { delete _loaded[key]; no(new Error('Could not load ' + key)); }; document.head.append(s); })); }
let _dl; const dlCap = () => _dl || (_dl = (window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null)));
async function saveFile(filename, blob) {
  const cap = await dlCap();
  if (cap) { try { await cap.save({ filename, data: blob }); toast('Saved ' + filename); return true; } catch (e) { if (e?.code === 'declined') return false; } }
  try { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Downloading ' + filename); return true; }
  catch { toast('Downloads are not available in this view'); return false; }
}
