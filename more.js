'use strict';
/* ================= GasFika: more features (booking ahead, reorder, alerts, buy-back, places, deals, stamps, routes, closing, reports) ================= */
const tomorrowKey = () => dayKey(Date.now() + 864e5);
const dayNo = () => Math.floor((Date.now() + 3 * 36e5) / 864e5);
const S2 = () => SHOP.settings;
if (!S2().buyback) { S2().buyback = { '6 kg': 900, '13 kg': 2000, credit: 200 }; S2().dealPct = 15; S2().weekendCut = 400; S2().stampsFor = 5; S2().winbackDays = 45; saveShop(); }
if (!SHOP.promos.some(p => p.code === 'RUDI100')) { SHOP.promos.push({ id: 'p6', type: 'code', title: 'Welcome back: KSh 100 off with code RUDI100', code: 'RUDI100', amount: 100, min: 1300, limit: 300, active: true, start: '2026-12-01', end: '2027-03-31', used: 4 }); saveShop(); }
TITLES.sell = 'Sell an empty cylinder'; TITLES.again = 'Order my usual';

/* ---------- sample data for the new features (once) ---------- */
(function seedMore() { if (OPS.more1) return; let sd = 911; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const notes = ['Asante for always coming early!', 'You saved my supper tonight', 'Thank you for carrying it to the 4th floor', 'Polite as always', 'Fast even in the rain', 'Thanks for checking the hose', 'God bless you bro', 'Thank you for calling before you came'];
  const good = ['On time', 'Polite', 'Called ahead', 'Helped connect', 'Clean cylinder'], bad = ['Late', 'Hard to reach'];
  for (const o of OPS.orders) { if (o.tip && rnd() < .55) o.tipNote = pick(notes); if (o.rating) { const pool = o.rating >= 4 ? good : [...bad, 'Polite']; o.reasons = [...new Set([pick(pool), ...(rnd() < .4 ? [pick(pool)] : [])])]; } }
  const tm = tomorrowKey(), now = new Date(), people = [['Wanjiru Kimani', '0712 448 210', 'Juja Town', 'Juja Square, behind Naivas', 'kgas-6'], ['Brian Omondi', '0745 220 913', 'JKUAT / Gate A', 'Gate B, near the stage', 'total-6'], ['Mercy Njeri', '0723 901 554', 'Highpoint', 'Highpoint Phase 2', 'pro-13'], ['Ian Kiptoo', '0798 330 172', 'Gachororo', 'Gachororo Road', 'kgas-6'], ['Faith Achieng', '0711 562 840', 'Juja Town', 'Mugutha Road', 'afri-6']];
  people.forEach(([n, ph, z, a, sku], i) => { const p = P(sku); if (!p) return; const c = new Date(now.getTime() - (i + 1) * 47 * 6e4); OPS.orders.unshift({ id: 'GF-' + dayKey(c).slice(2).replaceAll('-', '') + '-' + rid(4), created: c.toISOString(), name: n, phone: normPhone(ph), zone: z, address: a, sku, item: label(p), qty: 1, unit: p.price, cost: Math.round(p.price * .84), fee: SHOP.zones[z], total: p.price + SHOP.zones[z], status: 'confirmed', rider: '', pay: i === 2 ? 'cash' : 'mpesa', payment_state: 'unpaid', paid_at: null, ref: '', source: pick(['WhatsApp', 'Website']), addons: {}, emergency: false, tip: 0, pin: String(1000 + Math.floor(rnd() * 9000)), slot: 'Tomorrow, early morning (5–7 am)', forDate: tm }); });
  OPS.orders.sort((a, b) => b.created.localeCompare(a.created));
  OPS.buyback = [{ id: 'BB-' + rid(4), created: new Date(now - 2 * 864e5).toISOString(), name: 'Kevin Mutua', phone: '0729 114 506', zone: 'Kalimoni', estate: 'Kalimoni Mission', brand: 'K-Gas', size: '6 kg', cond: 'good', qty: 1, way: 'credit', quote: 1100, status: 'collected', paid: 1100 },
    { id: 'BB-' + rid(4), created: new Date(now - 864e5).toISOString(), name: 'Sharon Wekesa', phone: '0701 883 291', zone: 'Juja South', estate: 'Juja South estate', brand: 'TotalEnergies', size: '13 kg', cond: 'fair', qty: 1, way: 'cash', quote: 1600, status: 'pending' },
    { id: 'BB-' + rid(4), created: new Date(now - 5 * 36e5).toISOString(), name: 'Dennis Kariuki', phone: '0714 650 337', zone: 'Gachororo', estate: 'Kwa Mutonya', brand: 'Afrigas', size: '6 kg', cond: 'good', qty: 2, way: 'cash', quote: 1800, status: 'pending' }];
  OPS.alerts = [['Joy Nyambura', '0722 318 440', 'kgas-6'], ['Collins Barasa', '0796 201 877', 'total-13'], ['Purity Moraa', '0708 552 106', 'pro-6'], ['Victor Ouma', '0717 909 243', 'kgas-13'], ['Halima Abdi', '0740 615 382', 'total-6']].map(([n, ph, sku], i) => ({ id: 'AL-' + rid(4), name: n, phone: normPhone(ph), sku, at: (P(sku)?.price || 0) + (i === 1 ? 100 : 0), created: new Date(now - (i + 2) * 864e5).toISOString(), done: false }));
  OPS.closings = []; for (let d = 7; d >= 1; d--) { const k = dayKey(now - d * 864e5), ds = OPS.orders.filter(o => o.status === 'delivered' && dayKey(o.deliveredAt || o.created) === k); OPS.closings.push({ day: k, at: new Date(new Date(k + 'T22:40').getTime()).toISOString(), by: 'Admin', sales: ds.reduce((a, o) => a + o.total, 0), delivered: ds.length, cash: ds.filter(o => o.pay === 'cash').reduce((a, o) => a + o.total, 0), checks: 4, stockDiff: d === 3 ? -1 : 0, note: d === 3 ? 'One Afrigas 6 kg short. Recounted, logged as a loss.' : '' }); }
  OPS.winback = {}; OPS.more1 = true; saveOps(); })();

/* ================= 1. book for tomorrow morning ================= */
function extendOrder(o, r, f) {
  if (/^Tomorrow/.test(o.slot)) o.forDate = tomorrowKey();
  const tn = $('tip-note').value.trim(); if (o.tip && tn) o.tipNote = tn;
  if ($('want-pts')?.checked) o.wantPoints = true;
  if (window.GATE_PHOTO) { o.hasGate = true; window.LAST_GATE = window.GATE_PHOTO; }
  if ($('save-place').checked) savePlace({ label: $('place-label').value, zone: o.zone, estate: o.estate, house: o.house, landmark: o.landmark, photo: window.GATE_PHOTO || '' });
  window.GATE_PHOTO = ''; drawGate(); $('tip-note').value = ''; $('tipnote-wrap').hidden = true;
}
function slotHint() { const h = nbo().getHours(), s = $('slot'); if ((h >= 20 || h < 5) && s.value === 'As soon as possible') s.value = 'Tomorrow, early morning (5–7 am)'; }

/* ================= 7 + 8. saved places and gate photo ================= */
const myPlaces = () => store.get('gf_places', []);
function savePlace(p) { const l = myPlaces().filter(x => x.label !== p.label || p.label === 'Other'); l.unshift(p); try { store.set('gf_places', l.slice(0, 4)); } catch { p.photo = ''; store.set('gf_places', l.slice(0, 4)); } }
function drawPlaces() { const row = $('places-row'), l = myPlaces(); row.hidden = !l.length; row.replaceChildren(); if (!l.length) return; row.append(el('span', 'Saved places', 'small'));
  l.forEach(p => row.append(btn(p.label + ' · ' + p.estate, 'place-chip', () => { const f = $('oform'); $('zone').value = p.zone; f.estate.value = p.estate; f.house.value = p.house || ''; f.landmark.value = p.landmark || ''; window.GATE_PHOTO = p.photo || ''; drawGate(); summary(); toast('Address filled in'); }))); }
function drawGate() { const t = $('gate-thumb'); t.replaceChildren(); t.style.backgroundImage = window.GATE_PHOTO ? `url(${window.GATE_PHOTO})` : ''; t.classList.toggle('has', !!window.GATE_PHOTO); if (!window.GATE_PHOTO) t.append(el('span', '📷')); }
function shrinkPhoto(file) { return new Promise((ok, no) => { const fr = new FileReader(); fr.onerror = no; fr.onload = () => { const im = new Image(); im.onerror = no; im.onload = () => { const k = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .72)); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }
async function shareGate(o) { const data = window.LAST_GATE; if (!data) return; const blob = await (await fetch(data)).blob(), file = new File([blob], `gate ${o.id}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `Gate photo for GasFika order ${o.id}` }); return; } catch { } }
  await saveFile(`gate ${o.id}.jpg`, blob); toast('Photo saved. Attach it in WhatsApp to ' + S().waShow); }

/* ================= 11-13. deal of the day, weekend bundle, stamp card ================= */
function dealToday() { const l = SHOP.accessories.filter(a => a.photo && a.stock > 0 && a.price >= 200); return l.length ? l[dayNo() % l.length] : null; }
const dealPrice = a => Math.round(a.price * (100 - S2().dealPct) / 100 / 10) * 10;
const isWeekend = () => [5, 6].includes(new Date().getDay());
function stamps() { const done = myOrders().filter(o => isDone(o) && !o.stampFree && o.status !== 'cancelled').length, used = myOrders().filter(o => o.stampFree).length; return Math.max(0, done - used * S2().stampsFor); }
const _quote = quote;
quote = function () { const r = _quote(); const dl = dealToday();
  const addD = (t, v) => { if (v > 0) { r.D.push([t, v]); r.disc += v; } };
  if (dl && CART.addons[dl.id] > 0) addD(`Deal of the day: ${dl.name} (−${S2().dealPct}%)`, (dl.price - dealPrice(dl)) * CART.addons[dl.id]);
  if (isWeekend() && r.p?.size === '13 kg' && CART.addons.cooker2 > 0) addD('Weekend cook-out bundle', S2().weekendCut);
  const st = 0; r.stamps = st;
  if (false) { const i = r.L.findIndex(x => x[0].startsWith('Delivery ·')); if (i >= 0) { r.L[i] = [r.L[i][0] + ' (stamp card)', 0]; r.gross -= r.fee; r.fee = 0; r.stamp = true; r.notes.push(`Stamp card: this delivery is free (${S2().stampsFor} stamps)`); const g = r.D.findIndex(x => x[0].startsWith('Neighbour group')); if (g >= 0) { r.disc -= r.D[g][1]; r.D.splice(g, 1); } } }
  r.total = Math.max(0, r.gross - r.disc); return r; };
function stampCard(st) { const n = S2().stampsFor, c = el('div', '', 'stampcard'); const h = el('div', '', 'line'); h.style.margin = '0'; h.append(el('b', 'Stamp card'), el('span', st >= n ? 'Next delivery free' : `${n - st} more for free delivery`, 'small')); c.append(h);
  const dots = el('div', '', 'stamps'); for (let i = 0; i < n; i++) { const d2 = el('span', i < st ? '✓' : String(i + 1), i < st ? 'on' : ''); d2.style.animationDelay = i * 80 + 'ms'; dots.append(d2); } dots.append(el('span', 'FREE', 'free' + (st >= n ? ' on' : ''))); c.append(dots); return c; }

/* ================= customer pages: wrappers ================= */
const _summary = summary;
summary = function () { const was = $('want-pts')?.checked; _summary(); const sb = $('stamp-box'); if (!sb) return; const l = el('label', '', 'check'), cb = inp('checkbox'); cb.id = 'want-pts'; cb.checked = !!was; l.append(cb, el('span', `Use my Moto points on this order. The shop checks the points on your number and takes ${money(S().redeemKsh)} off for every ${S().redeemPts} points.`)); sb.append(l, el('p', `Stamp card: every ${S2().stampsFor + 1}th delivery to your number is free. The shop applies it when confirming.`, 'small')); };
const _renderAddons = renderAddons;
renderAddons = function () { _renderAddons(); const dl = dealToday(); if (!dl) return; const i = SHOP.accessories.indexOf(dl), b = $('addons').children[i]; if (b) { b.classList.add('deal'); b.append(el('i', `Deal −${S2().dealPct}%`, 'deal-tag')); } };
const _renderAcc = RENDER.accessories;
RENDER.accessories = () => { _renderAcc(); const dl = dealToday(), g = $('acc-grid'); $('acc-deal')?.remove(); if (!dl) return; const i = SHOP.accessories.indexOf(dl); const card = g.children[i]; if (card) { card.classList.add('deal'); card.querySelector('.ph')?.append(el('span', `Today −${S2().dealPct}%`, 'deal-tag')); }
  const bn = el('div', '', 'deal-banner card'); bn.id = 'acc-deal'; const ph = el('div', '', 'ph'); ph.append(accImg(dl)); const t = el('div'); const left = new Date(); left.setHours(24, 0, 0, 0); const hrs = Math.ceil((left - Date.now()) / 36e5);
  t.append(el('span', 'Deal of the day', 'eyebrow'), el('h2', dl.name), el('p', '', 'deal-price')); t.lastChild.append(el('s', money(dl.price)), el('b', money(dealPrice(dl)))); t.append(el('p', `Add it to any order today. Ends in ${hrs} hour${hrs === 1 ? '' : 's'}. A new deal every day.`, 'small'), btn('Add to my order', 'btn', () => { CART.addons[dl.id] = Math.max(1, CART.addons[dl.id] || 0); saveCart(); location.hash = 'order'; }));
  bn.append(ph, t); g.before(bn); };
const _renderOffers = RENDER.offers;
RENDER.offers = () => { _renderOffers(); const box = $('promo-list'), dl = dealToday();
  const add = (kind, title, cond, act) => { const c = el('div', '', 'card promo-card extra'); c.append(el('span', kind, 'kind'), el('h3', title), el('p', cond, 'muted')); if (act) c.append(act); box.append(c); };
  if (dl) add('Deal of the day', `${dl.name}: ${money(dealPrice(dl))}`, `Was ${money(dl.price)}. A different accessory every day.`, link('Add to an order', '#accessories', 'btn ghost sm'));
  add('Weekend cook-out', `${money(S2().weekendCut)} off a 13 kg cylinder with the glass-top cooker`, 'Fridays and Saturdays. Add the 2-burner cooker to any 13 kg order.' + (isWeekend() ? ' On today.' : ''), link('See the cooker', '#accessories', 'btn ghost sm'));
  add('Stamp card', `Free delivery after ${S2().stampsFor} orders`, 'Every delivered order to your phone number adds a stamp, on any device. The shop applies the free delivery when it confirms your order.', link('Check my stamps', '#offers', 'btn ghost sm')); };
const _renderHome = RENDER.home;
RENDER.home = () => { _renderHome(); const q = $('quick-row'); q.replaceChildren(); const last = myOrders().find(o => o.sku);
  const tile = (ey, h, p, href, cls) => { const a = link('', href, 'quick ' + (cls || '')); a.append(el('span', ey, 'eyebrow'), el('b', h), el('span', p, 'small')); q.append(a); };
  if (last) tile('One tap', 'Order my usual', `${last.item.replace(' · refill', '')} to ${last.estate}`, '#again', 'dark'); else tile('Plan ahead', 'Book for tomorrow 5–7 am', 'Order tonight, wake up to gas', '#order', 'dark');
  const dl = dealToday(); if (dl) tile('Deal of the day', dl.name, `${money(dealPrice(dl))} today, was ${money(dl.price)}`, '#accessories');
  tile('Buy-back', 'Sell your spare empty', `Up to ${money(S2().buyback['13 kg'])} for a 13 kg`, '#sell');
  tile('Stamp card', `Every ${S2().stampsFor + 1}th delivery free`, 'Counted on your phone number', '#offers'); };

/* ================= 3. price drop alerts ================= */
const _priceWatch = priceWatch;
priceWatch = function () { const w = _priceWatch(); const f = el('form', '', 'alert-form'); const s = el('select'); s.append(...SHOP.products.filter(p => p.kind === 'refill').map(p => opt(p.sku, `${p.brand} ${p.size} · now ${money(p.price)}`)));
  const a = getAcct(), ph = inp('tel', { maxLength: 16, placeholder: '07XX XXX XXX', value: a ? showPhone(a.phone) : '' }), m = el('p', '', 'msg');
  f.append(el('b', 'Tell me when it gets cheaper'), lab('Cylinder', s), lab('Mobile number', ph), el('button', 'Alert me on WhatsApp', 'btn wa sm'), m);
  f.onsubmit = e => { e.preventDefault(); const n = normPhone(ph.value); if (!n) { m.textContent = 'Enter a valid mobile number.'; return; } OPS.alerts = OPS.alerts || []; if (OPS.alerts.some(x => x.phone === n && x.sku === s.value && !x.done)) { m.className = 'msg ok'; m.textContent = 'You are already on the list for this one.'; return; }
    OPS.alerts.unshift({ id: 'AL-' + rid(4), name: a?.name || 'Customer', phone: n, sku: s.value, at: P(s.value).price, created: new Date().toISOString(), done: false }); saveOps(); window.open(waLink(`Hello GasFika, please tell me when ${label(P(s.value)).replace(' · refill', '')} refill drops below ${money(P(s.value).price)}. My number: ${showPhone(n)}`), '_blank', 'noopener'); m.className = 'msg ok'; m.textContent = `Send the WhatsApp message and we will tell you when ${label(P(s.value)).replace(' · refill', '')} drops below ${money(P(s.value).price)}.`; };
  w.append(f); return w; };

/* ================= 4. buy-back page ================= */
function sellQuote() { const size = $('sl-size').value, cond = $('sl-cond').value, q = Number($('sl-qty').value), way = document.querySelector('[name=sl-way]:checked').value;
  const base = S2().buyback[size] || 0, k = { good: 1, fair: .8, poor: .55 }[cond], each = Math.round(base * k / 50) * 50 + (way === 'credit' ? S2().buyback.credit : 0); return { size, cond, q, way, each, total: each * q }; }
function drawSell() { const r = sellQuote(), o = $('sl-out'); o.replaceChildren(); o.append(el('div', money(r.total), 'sell-big'), el('p', `${r.q} × ${$('sl-brand').value} ${r.size} · ${money(r.each)} each`, 'muted'), el('p', r.way === 'credit' ? `Taken off your next refill. Includes ${money(S2().buyback.credit)} extra for choosing credit.` : 'Paid by M-Pesa or cash when the rider collects it.', 'small'));
  const im = cylImg($('sl-brand').value === 'Other' ? 'K-Gas' : $('sl-brand').value, r.size); im.classList.add('sell-cyl'); o.prepend(im); $('sl-credit-note').textContent = `${money(S2().buyback.credit)} more per cylinder as money off a refill`; }
RENDER.sell = () => { const b = $('sl-brand'); if (!b.options.length) { b.append(...brands().map(x => opt(x, x)), opt('Other', 'Other brand')); zoneOpts($('sl-zone'), false); const a = getAcct(); if (a) { $('sl-name').value = a.name; $('sl-phone').value = showPhone(a.phone); if (a.zone) $('sl-zone').value = a.zone; } } drawSell(); };
function initSell() { $('sell-form').addEventListener('change', drawSell); $('sell-form').addEventListener('submit', e => { e.preventDefault(); const m = $('sl-msg'); m.className = 'msg'; const ph = normPhone($('sl-phone').value);
  if ($('sl-name').value.trim().length < 2) { m.textContent = 'Enter your name.'; return; } if (!ph) { m.textContent = 'Enter a valid mobile number.'; return; } if (!$('sl-estate').value.trim()) { m.textContent = 'Tell us where to collect it.'; return; }
  const r = sellQuote(), x = { id: 'BB-' + rid(4), created: new Date().toISOString(), name: $('sl-name').value.trim(), phone: ph, zone: $('sl-zone').value, estate: $('sl-estate').value.trim(), brand: $('sl-brand').value, size: r.size, cond: r.cond, qty: r.q, way: r.way, quote: r.total, status: 'pending' };
  OPS.buyback = OPS.buyback || []; OPS.buyback.unshift(x); saveOps();
  const txt = ['Hello GasFika, I want to sell an empty cylinder.', 'Request: ' + x.id, `${x.qty} × ${x.brand} ${x.size} (${$('sl-cond').selectedOptions[0].text})`, `Quote: ${money(x.quote)} ${x.way === 'credit' ? 'as refill credit' : 'cash'}`, `Collect from: ${x.estate}, ${x.zone}`, 'Name: ' + x.name, 'Phone: ' + showPhone(ph)].join('\n');
  window.open(waLink(txt), '_blank', 'noopener'); m.className = 'msg ok'; m.textContent = `Request ${x.id} sent. We will confirm a collection time on WhatsApp.`; }); }

/* ================= 2. one-tap reorder ================= */
let INSTALL = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL = e; });
function installBtn() { return btn('Add GasFika to my home screen', 'btn ghost', async () => { if (INSTALL) { INSTALL.prompt(); INSTALL = null; return; } toast(/iphone|ipad/i.test(navigator.userAgent) ? 'Tap Share, then "Add to Home Screen"' : 'Open the browser menu ⋮ and tap "Add to Home screen"'); }); }
RENDER.again = () => { const box = $('again-body'); box.replaceChildren(); const c = el('div', '', 'card pad again'); const last = myOrders().find(o => o.sku && P(o.sku)), a = getAcct();
  const prod = last ? P(last.sku) : a ? SHOP.products.find(p => p.brand === a.brand && p.size === a.size && p.kind === 'refill') : null;
  if (!prod) { c.append(el('span', 'Order my usual', 'eyebrow'), el('h2', 'Order once and we remember'), el('p', 'After your first order, this page reorders the same cylinder to the same address in one tap.', 'muted'), link('Order gas →', '#order', 'btn')); box.append(c); return; }
  const place = last ? { zone: last.zone, estate: last.estate, house: last.house, landmark: last.landmark } : myPlaces()[0] || { zone: a.zone, estate: a.estate || '' };
  const ph = el('div', '', 'again-ph'); ph.append(cylImg(prod.brand, prod.size)); const t = el('div'); t.append(el('span', 'Your usual', 'eyebrow'), el('h2', `${prod.brand} ${prod.size} refill`), el('p', [place.estate, place.house, place.zone].filter(Boolean).join(', '), 'muted'));
  const fee = SHOP.zones[place.zone] || 0; t.append(line('Gas', money(prod.price)), line('Delivery', money(fee)), line('About', money(prod.price + fee), 'total'), el('p', 'Offers, your stamp card and Moto Rewards are applied when you send.', 'small'));
  const pay = el('select'); ['M-Pesa on delivery', 'M-Pesa now', 'Cash on delivery'].forEach(v => pay.append(opt(v, v))); if (last?.pay && !last.pamoja) pay.value = last.pay; const when = el('select'); ['As soon as possible', 'Tomorrow, early morning (5–7 am)', 'Evening (5–8 pm)'].forEach(v => when.append(opt(v, v))); if (nbo().getHours() >= 20) when.value = 'Tomorrow, early morning (5–7 am)';
  const g = el('div', '', 'fields'); g.append(lab('Pay with', pay), lab('When', when)); t.append(g);
  const m = el('p', '', 'msg'), go = btn('Order now on WhatsApp', 'btn wa wide', () => { const f = $('oform'), nm = last?.name || a?.name, phn = last?.phone || a?.phone; if (!nm || !phn || !place.estate) { location.hash = 'order'; return; }
    CART.kind = 'refill'; CART.brand = prod.brand; CART.size = prod.size; CART.sku = prod.sku; CART.addons = {}; saveCart(); segs(); $('zone').value = place.zone; f.estate.value = place.estate; f.house.value = place.house || ''; f.landmark.value = place.landmark || ''; f.name.value = nm; f.phone.value = showPhone(phn); $('qty').value = '1';
    f.slot.value = when.value; document.querySelector('[name=speed][value=standard]').checked = true; const pr = document.querySelector(`[name=pay][value="${pay.value}"]`); if (pr) pr.checked = true; $('pamoja-box').hidden = true; $('terms').checked = true; $('is-gift').checked = false; $('gift-box').hidden = true; summary();
    f.requestSubmit(); const o = window.LAST_ORDER; if (o && location.hash === '#sent') { markSent(o.id); window.open(waLink(orderText(o)), '_blank', 'noopener'); } else m.textContent = $('omsg').textContent || 'Please check your details on the order page.'; });
  t.append(go, m); c.append(ph, t); box.append(c);
  const ins = el('div', '', 'card pad install'); ins.append(el('span', 'Faster next time', 'eyebrow'), el('h3', 'Put GasFika on your home screen'), el('p', 'Long-press the GasFika icon and choose "Order my usual gas". Two taps from empty to ordered.', 'muted'), installBtn()); box.append(ins); };

/* ================= 5, 6, 9, 10. orders, receipts, gifts, ratings ================= */
const _trackCard = trackCard;
trackCard = function (o) { const c = _trackCard(o); if (o.sku && P(o.sku)) { const b = btn('Repeat this order', 'btn ghost sm', () => repeatOrder(o)); b.style.cssText = 'margin:12px 0 0 8px'; c.append(b); } return c; };
function repeatOrder(o) { const p = P(o.sku), f = $('oform'); CART.kind = p.kind === 'new' ? 'new' : p.kind === 'business' ? 'refill' : 'refill'; CART.brand = p.brand; CART.size = p.size; CART.sku = p.sku; CART.addons = { ...(o.addons || {}) }; saveCart();
  location.hash = 'order'; setTimeout(() => { segs(); if (SHOP.zones[o.zone] != null) $('zone').value = o.zone; f.estate.value = o.estate || ''; f.house.value = o.house || ''; f.landmark.value = o.landmark || ''; $('qty').value = String(o.qty || 1); summary(); toast('Same order filled in. Check and send.'); }, 60); }
const _renderSent = RENDER.sent;
RENDER.sent = () => { _renderSent(); const o = window.LAST_ORDER, c = $('sent-body').firstChild; if (!o || !c) return; const acts = c.querySelector('.acts');
  if (o.forDate) { const n = el('div', '', 'note'); n.append(el('strong', 'Booked for tomorrow morning'), el('p', `Your rider brings it between 5 and 7 am on ${fmtDay(o.forDate + 'T06:00')}. Send the WhatsApp message tonight so we can plan the route.`, 'small')); c.insertBefore(n, c.children[2]); }
  if (o.hasGate) { const g = el('div', '', 'note'); g.append(el('strong', 'Send your gate photo too'), el('p', 'WhatsApp cannot attach a photo from a link, so share it right after your order message.', 'small'), btn('Share gate photo', 'btn ghost sm', () => shareGate(o))); c.insertBefore(g, acts); }
  if (o.giftTo) { const gc = c.querySelector('.giftcard'); if (gc) gc.append(link('Or send by SMS', `sms:+254${o.giftTo.phone.slice(1)}?body=${encodeURIComponent(giftShareText(o))}`, 'btn ghost sm')); }
  if (o.tipNote) c.insertBefore(el('p', `Your note to the rider: “${o.tipNote}”`, 'small'), acts); };
const REASONS = { good: ['On time', 'Polite', 'Called ahead', 'Helped connect', 'Clean cylinder'], bad: ['Late', 'Hard to reach', 'Rude', 'Wrong cylinder'] };
function rateBox(o) { const w = el('div'); w.style.marginTop = '14px';
  if (o.rating) { w.append(el('p', `You rated this delivery ${'★'.repeat(o.rating)}${'☆'.repeat(5 - o.rating)}${o.reasons?.length ? ' · ' + o.reasons.join(', ') : ''}${o.comment ? ' · “' + o.comment + '”' : ''}`, 'small')); return w; }
  w.append(el('strong', T('Rate your rider', 'Mpe mpanda alama'))); const s = el('div', '', 'stars'), chips = el('div', '', 'chips'); let val = 0; const pickd = new Set();
  const drawChips = () => { chips.replaceChildren(); if (!val) return; for (const t of val >= 4 ? REASONS.good : [...REASONS.bad, 'Polite']) { const b = btn(t, 'chip-btn'); b.setAttribute('aria-pressed', String(pickd.has(t))); b.onclick = () => { pickd.has(t) ? pickd.delete(t) : pickd.add(t); drawChips(); }; chips.append(b); } };
  const paint = () => [...s.children].forEach((b, i) => b.classList.toggle('on', i < val));
  for (let i = 1; i <= 5; i++) { const b = btn('★', ''); b.setAttribute('aria-label', i + ' stars'); b.onclick = () => { val = i; pickd.clear(); paint(); drawChips(); }; s.append(b); }
  const cmt = inp('text', { maxLength: 120, placeholder: 'Anything else? (optional)' });
  const send = btn('Send rating', 'btn dark sm', () => { if (!val) { toast('Tap the stars to rate'); return; } const rs = [...pickd]; setLocal(o.id, { rating: val, comment: cmt.value.trim(), reasons: rs }); opsRate(o.id, val, cmt.value.trim(), rs); toast('Thank you for your rating'); RENDER.track(); }); send.style.marginTop = '10px';
  w.append(s, chips, cmt, send); return w; }
function opsRate(id, r, c, reasons) { const x = opsFind(id); if (x) { x.rating = r; x.comment = c; x.reasons = reasons || []; saveOps(); } }
function riderSays(id) { const rated = OPS.orders.filter(o => o.rider === id && o.reasons?.length), cnt = {}; rated.forEach(o => o.reasons.forEach(r => cnt[r] = (cnt[r] || 0) + 1)); const notes = OPS.orders.filter(o => o.rider === id && o.tipNote).slice(0, 4); return { top: Object.entries(cnt).sort((a, b) => b[1] - a[1]), notes }; }
const _drawRider = drawRider;
drawRider = function (r) { _drawRider(r); const s = riderSays(r.id), box = $('rd-app'), c = el('div', '', 'card pad rd-says'); c.append(el('span', 'What customers say', 'eyebrow'));
  const tags = el('div', '', 'chips'); s.top.slice(0, 6).forEach(([t, n]) => tags.append(el('span', `${t} · ${n}`, 'chip-btn' + (REASONS.bad.includes(t) ? ' bad' : '')))); c.append(tags);
  for (const o of s.notes) { const q = el('blockquote', '“' + o.tipNote + '”'); q.append(el('cite', `${o.name.split(' ')[0]} · tipped ${money(o.tip)} · ${fmtDay(o.deliveredAt || o.created)}`)); c.append(q); }
  if (!s.top.length && !s.notes.length) c.append(el('p', 'Ratings and thank-you notes from customers show here.', 'small'));
  box.insertBefore(c, box.querySelector('.rd-cash')); };

/* account: my places + install */
const _renderSignup = RENDER.signup;
RENDER.signup = () => { _renderSignup(); const box = $('acct'); if (box.hidden) return; const c = el('div', '', 'card pad'); c.style.marginTop = '16px'; c.append(el('span', 'Saved places', 'eyebrow'), el('h3', 'Where we deliver for you'));
  const l = myPlaces(); if (!l.length) c.append(el('p', 'Tick "Save this address" when you order and it shows here.', 'small'));
  l.forEach((p, i) => { const r = el('div', '', 'place-row'); const th = el('span', '', 'gate-thumb' + (p.photo ? ' has' : '')); if (p.photo) th.style.backgroundImage = `url(${p.photo})`; else th.append(el('span', '📍')); const t = el('div'); t.append(el('b', p.label), el('span', [p.estate, p.house, p.zone].filter(Boolean).join(', '), 'small')); r.append(th, t, btn('Remove', 'btn ghost sm', () => { const x = myPlaces(); x.splice(i, 1); store.set('gf_places', x); RENDER.signup(); })); c.append(r); });
  c.append(installBtn()); box.append(c); };

/* ================= ADMIN ================= */
const TABI = (k, after, t, d) => { const i = TABS.findIndex(x => x[0] === after); TABS.splice(i + 1, 0, [k, t, d]); };
TABI('routes', 'orders', 'Delivery routes', 'M5 19a2 2 0 1 0 0-.01M19 7a2 2 0 1 0 0-.01M5 17V11a4 4 0 0 1 4-4h6M19 9v4a4 4 0 0 1-4 4H9');
TABI('alerts', 'promos', 'Price alerts', 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4');
TABI('buyback', 'cyl', 'Buy-back', 'M4 7h13l-3-3M20 17H7l3 3M9 7v10m6-10v10');
TABI('close', 'exp', 'Close the day', 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 3h5v5');
const waCust = (ph, t) => 'https://wa.me/254' + String(ph).slice(1) + '?text=' + encodeURIComponent(t);
const goTab = k => { TAB = k; drawSide(); drawTab(); window.scrollTo(0, 0); };

/* 16. restock */
function restockList() { const rows = []; for (const p of SHOP.products) if (p.stock <= p.low) rows.push({ n: label(p).replace(' · refill', ' refill'), have: p.stock, need: Math.max(p.low * 3 - p.stock, p.low) }); for (const a of SHOP.accessories) if (a.stock <= 5) rows.push({ n: a.name, have: a.stock, need: Math.max(15 - a.stock, 5) }); return rows; }
function restockCard() { const rows = restockList(), c = el('div', '', 'card chart restock'); const h = el('div', '', 'line'); h.style.margin = '0 0 10px'; h.append(el('h3', rows.length ? `Restock: ${rows.length} item${rows.length === 1 ? '' : 's'} running low` : 'Stock levels are fine'));
  if (rows.length) { const txt = ['GasFika restock order ' + fmtDay(today() + 'T12:00'), ...rows.map(r => `• ${r.n}: ${r.need}`), 'Deliver to GasFika, Juja Town. Please confirm price and delivery time.'].join('\n'); const acts = el('div', '', 'acts'); acts.append(btn('Copy supplier order', 'btn ghost sm', async () => { try { await navigator.clipboard.writeText(txt); toast('Supplier order copied'); } catch { toast('Copy not allowed here'); } }), link('Send on WhatsApp', waTo(txt), 'btn wa sm', true)); h.append(acts); }
  c.append(h); if (rows.length) c.append(table(['Item', 'In stock', 'Suggested order'], rows.map(r => [r.n, String(r.have), String(r.need)]))); else c.append(el('p', 'Nothing is below its alert level.', 'small')); return c; }
const _admProducts = ADM.products; ADM.products = (b, a) => { _admProducts(b, a); b.prepend(restockCard()); };
const _admAcc = ADM.acc; ADM.acc = (b, a) => { _admAcc(b, a); b.prepend(restockCard()); };

/* 17. routes */
const ZONE_RIDER = { 'Juja Town': 'r1', 'JKUAT / Gate A': 'r1', 'Gachororo': 'r2', 'Highpoint': 'r2', 'Kalimoni': 'r2', 'Juja South': 'r3', 'Juja Farm': 'r3' };
let RVIEW = 'now';
ADM.routes = (b, acts) => { const tm = tomorrowKey(), zs = Object.keys(SHOP.zones);
  const pool = OPS.orders.filter(o => ['pending', 'confirmed', 'out_for_delivery'].includes(o.status) && (RVIEW === 'now' ? !(o.forDate && o.forDate > today()) : o.forDate === tm));
  const seg = el('div', '', 'seg'); [['now', 'Today, open orders'], ['tomorrow', 'Tomorrow 5–7 am']].forEach(([k, t]) => { const x = btn(t, ''); x.setAttribute('aria-pressed', String(RVIEW === k)); x.onclick = () => { RVIEW = k; drawTab(); }; seg.append(x); }); b.append(seg);
  b.append(el('p', `${pool.length} stop${pool.length === 1 ? '' : 's'}. Stops are grouped by rider and ordered by area, then estate, so neighbours are served in one trip.`, 'adm-note'));
  const by = {}; for (const o of pool) { const rd = o.rider || ZONE_RIDER[o.zone] || 'r1'; (by[rd] = by[rd] || []).push(o); }
  const grid2 = el('div', '', 'route-grid'); b.append(grid2);
  for (const r of SHOP.riders) { const l = (by[r.id] || []).sort((x, y) => zs.indexOf(x.zone) - zs.indexOf(y.zone) || String(x.address).localeCompare(String(y.address)) || (y.emergency ? 1 : 0) - (x.emergency ? 1 : 0)); const c = el('div', '', 'card route');
    const h = el('div', '', 'route-h'); h.append(el('span', r.name.split(' ').map(w => w[0]).join(''), 'av'), el('div')); h.lastChild.append(el('b', r.name), el('span', `${l.length} stop${l.length === 1 ? '' : 's'} · ${r.plate}${r.active ? '' : ' · off duty'}`, 'small')); c.append(h);
    if (!l.length) { c.append(el('p', 'No stops.', 'small')); grid2.append(c); continue; }
    const ol = el('ol', '', 'stops'); let zPrev = ''; for (const o of l) { if (o.zone !== zPrev) { ol.append(el('li', o.zone, 'zone')); zPrev = o.zone; } const li = el('li', '', o.emergency ? 'urgent' : ''); const t = el('div'); t.append(el('b', (o.address || '') + ' · ' + o.name), el('span', `${o.item.replace(' · refill', '')}${o.qty > 1 ? ' × ' + o.qty : ''} · ${o.pay === 'cash' ? 'collect ' + money(o.total) + ' cash' : o.payment_state === 'paid' ? 'paid' : 'M-Pesa ' + money(o.total)}${o.emergency ? ' · URGENT' : ''}${o.rider ? '' : ' · not assigned'}`, 'small')); li.append(t); ol.append(li); } c.append(ol);
    const stopsTxt = l.map((o, i) => `${i + 1}. ${o.address}, ${o.zone} · ${o.name} ${showPhone(o.phone)} · ${o.item.replace(' · refill', '')}${o.qty > 1 ? ' x' + o.qty : ''} · ${o.pay === 'cash' ? 'cash ' + money(o.total) : o.payment_state === 'paid' ? 'paid' : 'M-Pesa ' + money(o.total)}`);
    const msg = [`GasFika route for ${r.name.split(' ')[0]} · ${RVIEW === 'now' ? 'today' : 'tomorrow 5–7 am'}`, ...stopsTxt, 'Load the cylinders in this order. Call each customer before you arrive.'].join('\n');
    const dest = l[l.length - 1], wp = l.slice(0, -1).slice(0, 8).map(o => `${o.address}, ${o.zone}, Juja`).join('|'); const maps = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Juja Town, Kenya')}&destination=${encodeURIComponent(dest.address + ', ' + dest.zone + ', Juja')}${wp ? '&waypoints=' + encodeURIComponent(wp) : ''}&travelmode=driving`;
    const ac = el('div', '', 'acts'); ac.append(link('Send route', waCust(normPhone(r.phone), msg), 'btn wa sm', true), link('Map', maps, 'btn ghost sm', true)); const un = l.filter(o => !o.rider);
    if (un.length) ac.append(btn(`Assign ${un.length} to ${r.name.split(' ')[0]}`, 'btn dark sm', () => { un.forEach(o => { o.rider = r.id; if (o.status === 'pending') o.status = 'confirmed'; }); audit(`Assigned ${un.length} orders to ${r.name}`); saveOps(); drawTab(); })); c.append(ac); grid2.append(c); } };

/* 18. monthly report */
async function monthReportPDF(ym) { try { const d = await pdfDoc('a4'), RR = 198, X = 12; const inM = s => String(s || '').slice(0, 7) === ym, mName = new Date(ym + '-15').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });
  const ords = OPS.orders.filter(o => inM(o.created) && o.status !== 'cancelled'), done = ords.filter(o => o.status === 'delivered'), sales = done.reduce((a, o) => a + o.total, 0), cogs = done.reduce((a, o) => a + (o.cost || 0) * (o.qty || 1), 0), exps = OPS.expenses.filter(e => inM(e.day)), expT = exps.reduce((a, e) => a + e.amount, 0);
  const [y0, m0] = ym.split('-').map(Number), pym = m0 === 1 ? `${y0 - 1}-12` : `${y0}-${String(m0 - 1).padStart(2, '0')}`, cutDay = ym === today().slice(0, 7) ? new Date().getDate() : 31, pSales = OPS.orders.filter(o => String(o.created).slice(0, 7) === pym && +String(o.created).slice(8, 10) <= cutDay && o.status === 'delivered').reduce((a, o) => a + o.total, 0);
  const n = v => Math.round(v).toLocaleString('en-KE'), logo = await imgData('img/logo.png');
  if (logo) d.addImage(logo, 'PNG', X, 12, 10, 14.6); d.setFont('times', 'bold'); d.setFontSize(18); d.setTextColor(20); d.text('GasFika', 25, 18); d.setFont('times', 'normal'); d.setFontSize(8.5); d.setTextColor(95); d.text('Juja, Kiambu County, Kenya · Tel ' + S().callShow, 25, 23);
  d.setFont('times', 'bold'); d.setFontSize(15); d.setTextColor(20); d.text('Monthly Report', RR, 17, { align: 'right' }); d.setFont('times', 'normal'); d.setFontSize(9); d.setTextColor(90); d.text(mName, RR, 22.5, { align: 'right' }); d.text('Prepared ' + new Date().toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }) + ' by ' + (meStaff()?.name || 'Admin'), RR, 26.5, { align: 'right' });
  d.setDrawColor(30); d.setLineWidth(.6); d.line(X, 31, RR, 31); d.setLineWidth(.15); d.line(X, 32.2, RR, 32.2); let y = 42;
  const head = t => { if (y > 255) { d.addPage(); y = 20; } d.setFont('times', 'bold'); d.setFontSize(11); d.setTextColor(20); d.text(t, X, y); d.setDrawColor(170); d.setLineWidth(.2); d.line(X, y + 1.8, RR, y + 1.8); y += 8; };
  const tbl = (cols, rows, w) => { d.setFontSize(9.2); const draw = (cells, bold, fill) => { if (y > 272) { d.addPage(); y = 20; } if (fill) { d.setFillColor(235, 235, 235); d.rect(X, y - 4.6, RR - X, 6.6, 'F'); } d.setFont('times', bold ? 'bold' : 'normal'); d.setTextColor(25); let x = X; cells.forEach((c, i) => { const right = i > 0; d.text(String(c), right ? x + w[i] - 2 : x + 2, y, { align: right ? 'right' : 'left' }); x += w[i]; }); d.setDrawColor(200); d.setLineWidth(.15); d.line(X, y + 2, RR, y + 2); y += 6.6; }; draw(cols, true, true); rows.forEach(r => draw(r)); y += 5; };
  /* summary boxes */
  const box = [['Sales', 'KSh ' + n(sales)], ['Orders delivered', String(done.length)], ['Average order', 'KSh ' + n(done.length ? sales / done.length : 0)], [cutDay < 31 ? `vs 1–${cutDay} last month` : 'vs last month', pSales ? (sales >= pSales ? '+' : '') + Math.round((sales - pSales) / pSales * 100) + '%' : '—']];
  box.forEach(([k, v], i) => { const bx = X + i * 46.6; d.setDrawColor(190); d.setLineWidth(.25); d.rect(bx, y - 5, 44, 17); d.setFont('times', 'normal'); d.setFontSize(8.4); d.setTextColor(100); d.text(k.toUpperCase(), bx + 3, y); d.setFont('times', 'bold'); d.setFontSize(13); d.setTextColor(20); d.text(v, bx + 3, y + 8); }); y += 22;
  head('Profit and loss'); tbl(['', 'KSh'], [['Sales (delivered orders)', n(sales)], ['Less: cost of gas and accessories', '(' + n(cogs) + ')'], ['Gross profit', n(sales - cogs)], ['Less: running expenses', '(' + n(expT) + ')'], ['Net profit for the month', n(sales - cogs - expT)]], [140, 46]);
  const br = {}; done.forEach(o => { const k = o.item.split(' · ')[0]; br[k] = br[k] || [0, 0]; br[k][0] += o.qty || 1; br[k][1] += o.total; });
  head('Best sellers'); tbl(['Cylinder', 'Units', 'Sales (KSh)'], Object.entries(br).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([k, v]) => [k, String(v[0]), n(v[1])]), [110, 30, 46]);
  const hrs = {}; ords.forEach(o => { const h = new Date(o.created).getHours(); hrs[h] = (hrs[h] || 0) + 1; }); const topH = Object.entries(hrs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h, c]) => `${fmtHM(h + ':00')}–${fmtHM((+h + 1) + ':00')} (${c})`).join(', ');
  const wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], dw = {}; ords.forEach(o => { const k = new Date(o.created).getDay(); dw[k] = (dw[k] || 0) + 1; }); const topD = Object.entries(dw).sort((a, b) => b[1] - a[1])[0];
  head('When customers order'); d.setFont('times', 'normal'); d.setFontSize(9.6); d.setTextColor(40); d.text(d.splitTextToSize(`Busiest hours: ${topH || '—'}. Busiest day: ${topD ? wd[topD[0]] + ' (' + topD[1] + ' orders)' : '—'}. Emergency orders: ${ords.filter(o => o.emergency).length}.`, RR - X), X, y); y += 12;
  head('Riders'); tbl(['Rider', 'Deliveries', 'Avg time', 'Rating', 'Tips (KSh)'], SHOP.riders.map(r => { const ds = done.filter(o => o.rider === r.id), tm = ds.filter(o => o.deliveredAt).map(o => (new Date(o.deliveredAt) - new Date(o.created)) / 6e4), rt = ds.filter(o => o.rating); return [r.name, String(ds.length), tm.length ? Math.round(tm.reduce((a, x) => a + x, 0) / tm.length) + ' min' : '—', rt.length ? (rt.reduce((a, o) => a + o.rating, 0) / rt.length).toFixed(1) : '—', n(ds.reduce((a, o) => a + (o.tip || 0), 0))]; }), [70, 28, 30, 26, 32]);
  const ec = {}; exps.forEach(e => ec[e.category] = (ec[e.category] || 0) + e.amount); head('Expenses by category'); tbl(['Category', 'KSh'], [...Object.entries(ec).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, n(v)]), ['Total', n(expT)]], [140, 46]);
  const pm = { 'M-Pesa': 0, Cash: 0, 'Lipa Pamoja': 0 }; done.forEach(o => pm[o.pay === 'cash' ? 'Cash' : o.pay === 'pamoja' ? 'Lipa Pamoja' : 'M-Pesa'] += o.total); head('How customers paid'); tbl(['Method', 'KSh', 'Share'], Object.entries(pm).map(([k, v]) => [k, n(v), sales ? Math.round(v / sales * 100) + '%' : '—']), [110, 46, 30]);
  const cust = new Set(done.map(o => o.phone)).size, newC = OPS.customers.filter(c => inM(c.joined)).length; head('Customers'); d.setFont('times', 'normal'); d.setFontSize(9.6); d.setTextColor(40); d.text(d.splitTextToSize(`${cust} customers ordered this month, ${newC} of them new. Buy-back requests: ${(OPS.buyback || []).filter(x => inM(x.created)).length}. Price alerts waiting: ${(OPS.alerts || []).filter(a => !a.done).length}.`, RR - X), X, y);
  const pages = d.getNumberOfPages(); for (let i = 1; i <= pages; i++) { d.setPage(i); d.setDrawColor(170); d.setLineWidth(.2); d.line(X, 282, RR, 282); d.setFont('times', 'italic'); d.setFontSize(8); d.setTextColor(110); d.text('Management report prepared from GasFika records. Not audited.', X, 286); d.text(`Page ${i} of ${pages}`, RR, 286, { align: 'right' }); }
  await saveFile(`GasFika monthly report ${ym}.pdf`, d.output('blob')); logAudit({ what: 'Downloaded monthly report ' + ym }); saveOps(); } catch (e) { toast('Could not make the report. Check your connection.'); } }
const _admDash = ADM.dash;
ADM.dash = (b, acts) => { _admDash(b, acts); const months = [...new Set(OPS.orders.map(o => String(o.created).slice(0, 7)))].sort().reverse(), s = el('select', '', 'sm-select'); months.forEach(m => s.append(opt(m, new Date(m + '-15').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' }))));
  acts.append(s, btn('Monthly report (PDF)', 'btn dark sm', () => monthReportPDF(s.value)));
  const h = nbo().getHours(), closed = (OPS.closings || []).some(c => c.day === today()); if (h >= 21 && !closed) { const n = el('div', '', 'close-banner'); n.append(el('div')); n.firstChild.append(el('b', 'Time to close the day'), el('span', 'Count cash and stock, check nothing is left undelivered.', 'small')); n.append(btn('Close the day →', 'btn sm', () => goTab('close'))); b.prepend(n); } };

/* 19. win-back */
function winbackList() { const last = {}; for (const o of OPS.orders) { if (o.status !== 'delivered' || o.source === 'Business supply' || o.address === 'Business account') continue; const t = o.deliveredAt || o.created; if (!last[o.phone] || t > last[o.phone].t) last[o.phone] = { t, o, n: 0 }; } for (const o of OPS.orders) if (last[o.phone] && o.status === 'delivered') last[o.phone].n++;
  return Object.values(last).map(x => ({ ...x, days: Math.floor((Date.now() - new Date(x.t)) / 864e5) })).filter(x => x.days >= S2().winbackDays).sort((a, b) => a.days - b.days); }
function winbackCard() { const l = winbackList(), c = el('div', '', 'card chart'); const h = el('div', '', 'line'); h.style.margin = '0 0 6px'; h.append(el('h3', `Win back: ${l.length} customer${l.length === 1 ? '' : 's'} quiet for ${S2().winbackDays}+ days`)); c.append(h, el('p', 'Send a friendly WhatsApp with code RUDI100 (KSh 100 off). Customers you messaged are marked so nobody gets it twice.', 'small'));
  c.append(table(['Customer', 'Area', 'Usual', 'Last order', 'Orders', ''], l.slice(0, 25).map(x => { const o = x.o, first = o.name.split(' ')[0], sent = OPS.winback?.[o.phone]; const a = link(sent ? 'Sent ' + fmtDay(sent + 'T12:00') : 'Send message', waCust(o.phone, `Habari ${first}! It's GasFika. We haven't delivered your ${o.item.replace(' · refill', '')} for a while. If your gas is running low, use code RUDI100 for KSh 100 off your next refill. Reply here and we'll bring it.`), sent ? 'btn ghost sm' : 'btn wa sm', true); a.onclick = () => { OPS.winback = OPS.winback || {}; OPS.winback[o.phone] = today(); saveOps(); setTimeout(drawTab, 400); }; return [o.name, o.zone, o.item.replace(' · refill', ''), `${x.days} days ago`, String(x.n), a]; }))); return c; }
const _admCust = ADM.customers; ADM.customers = (b, a) => { _admCust(b, a); b.prepend(winbackCard()); };

/* 3. admin price alerts */
ADM.alerts = b => { const l = (OPS.alerts || []), drop = l.filter(x => !x.done && P(x.sku) && P(x.sku).price < x.at);
  const k = el('div', '', 'grid-k'); k.append(kpi('Waiting for a drop', l.filter(x => !x.done).length, 1), kpi('Price dropped, not told yet', drop.length), kpi('Told', l.filter(x => x.done).length)); b.append(k);
  b.append(el('p', 'Customers ask to be told when a cylinder gets cheaper. When you lower a price under Gas and prices, they show here with a ready WhatsApp message.', 'adm-note'));
  b.append(table(['Customer', 'Cylinder', 'Price when asked', 'Price now', 'Status', ''], l.map(x => { const p = P(x.sku); if (!p) return [x.name, x.sku, '', '', '', '']; const dropped = p.price < x.at;
    const act = x.done ? el('span', 'Told ' + fmtDay(x.done), 'small') : dropped ? (() => { const a = link('Send alert', waCust(x.phone, `Habari ${x.name.split(' ')[0]}! Good news from GasFika: ${p.brand} ${p.size} refill is now ${money(p.price)} (was ${money(x.at)}). Reply to order and we deliver today.`), 'btn wa sm', true); a.onclick = () => { x.done = new Date().toISOString(); saveOps(); setTimeout(drawTab, 400); }; return a; })() : btn('Remove', 'btn ghost sm', () => { OPS.alerts = l.filter(z => z !== x); saveOps(); drawTab(); });
    return [`${x.name} · ${showPhone(x.phone)}`, `${p.brand} ${p.size}`, money(x.at), money(p.price), el('span', x.done ? 'Told' : dropped ? 'Dropped' : 'Waiting', 'chip ' + (x.done ? 'delivered' : dropped ? 'pending' : 'confirmed')), act]; }))); };

/* 4. admin buy-back */
ADM.buyback = b => { const l = OPS.buyback || [], pend = l.filter(x => x.status === 'pending'), got = l.filter(x => x.status === 'collected');
  const k = el('div', '', 'grid-k'); k.append(kpi('Waiting for collection', pend.length, 1), kpi('Cylinders collected', got.reduce((a, x) => a + x.qty, 0)), kpi('Paid or credited', money(got.reduce((a, x) => a + (x.paid || 0), 0))), kpi('Quote per 6 kg / 13 kg', money(S2().buyback['6 kg']) + ' / ' + money(S2().buyback['13 kg']))); b.append(k);
  b.append(table(['Request', 'Customer', 'Cylinder', 'Quote', 'Status', ''], l.map(x => { const act = el('div', '', 'acts');
    if (x.status === 'pending') { act.append(btn('Collected', 'btn dark sm', () => { x.status = 'collected'; x.paid = x.quote; x.at = new Date().toISOString(); if (x.way === 'cash') OPS.expenses.unshift({ day: today(), category: 'Cylinder buy-back', amount: x.quote, note: `${x.id} · ${x.qty} × ${x.brand} ${x.size}` }); audit(`Buy-back ${x.id} collected`); saveOps(); drawTab(); }), btn('Decline', 'btn ghost sm', () => { x.status = 'declined'; saveOps(); drawTab(); }), link('WhatsApp', waCust(x.phone, `Habari ${x.name.split(' ')[0]}, GasFika here about your empty ${x.brand} ${x.size} (${x.id}). Our rider can collect it today. What time suits you?`), 'btn wa sm', true)); }
    return [x.id + ' · ' + fmtDay(x.created), `${x.name} · ${x.estate}, ${x.zone}`, `${x.qty} × ${x.brand} ${x.size} · ${x.cond}`, money(x.quote) + (x.way === 'credit' ? ' credit' : ' cash'), el('span', x.status, 'chip ' + ({ pending: 'pending', collected: 'delivered', declined: 'cancelled' })[x.status]), act]; })));
  const f = el('form', '', 'card pad edit-grid'), a6 = numIn(S2().buyback['6 kg']), a13 = numIn(S2().buyback['13 kg']), cr = numIn(S2().buyback.credit), m = el('p', '', 'msg'); f.append(el('h3', 'Buy-back prices'), lab('6 kg, good condition (KSh)', a6), lab('13 kg, good condition (KSh)', a13), lab('Extra when taken as refill credit', cr), el('button', 'Save', 'btn dark'), m);
  f.onsubmit = e => { e.preventDefault(); S2().buyback = { '6 kg': +a6.value, '13 kg': +a13.value, credit: +cr.value }; saveShop(); audit('Changed buy-back prices'); saveOps(); saved(m); }; b.append(f); };

/* 20. close the day */
ADM.close = b => { const td = today(), ords = OPS.orders.filter(o => dayKey(o.created) === td || (o.deliveredAt && dayKey(o.deliveredAt) === td)), done = ords.filter(o => o.status === 'delivered' && dayKey(o.deliveredAt || o.created) === td);
  const sales = done.reduce((a, o) => a + o.total, 0), cash = done.filter(o => o.pay === 'cash').reduce((a, o) => a + o.total, 0), mp = sales - cash, unpaid = OPS.orders.filter(o => o.status === 'delivered' && o.payment_state !== 'paid' && o.source !== 'Business supply'), open = OPS.orders.filter(o => ['pending', 'confirmed', 'out_for_delivery'].includes(o.status) && !(o.forDate && o.forDate > td));
  const already = (OPS.closings || []).find(c => c.day === td);
  const k = el('div', '', 'grid-k'); k.append(kpi('Delivered today', done.length, 1), kpi('Sales today', money(sales)), kpi('Cash with riders', money(cash)), kpi('M-Pesa and Pamoja', money(mp))); b.append(k);
  if (already) { const n = el('div', '', 'note green'); n.append(el('strong', `Day closed at ${new Date(already.at).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' })} by ${already.by}`), el('p', already.note || 'No notes.', 'small')); b.append(n); }
  const row = el('div', '', 'adm-row two-col');
  const c1 = el('div', '', 'card chart'); c1.append(el('h3', `Not delivered yet (${open.length})`)); if (!open.length) c1.append(el('p', 'Everything for today is delivered.', 'small')); open.slice(0, 8).forEach(o => { const r = el('div', '', 'att warn'); r.append(el('i'), el('div')); r.lastChild.append(el('b', `${o.id} · ${o.name}`), el('span', `${STN[o.status]} · ${riderName(o.rider)} · ${o.zone}`, 'small')); c1.append(r); });
  const c2 = el('div', '', 'card chart'); c2.append(el('h3', `Delivered but not paid (${unpaid.length})`)); if (!unpaid.length) c2.append(el('p', 'All delivered orders are paid.', 'small')); unpaid.slice(0, 8).forEach(o => { const r = el('div', '', 'att'); r.append(el('i'), el('div')); r.lastChild.append(el('b', `${o.id} · ${money(o.total)}`), el('span', `${o.name} · ${o.pay}`, 'small')); c2.append(r); });
  row.append(c1, c2); b.append(row);
  const f = el('form', '', 'card pad close-form'); f.append(el('h3', 'Stock count'), el('p', 'Count the full cylinders in the cage. Differences are recorded.', 'small'));
  const cnt = {}, sg = el('div', '', 'count-grid'); for (const p of SHOP.products.filter(p => p.kind !== 'business')) { const i = inp('number', { min: 0, value: p.stock }); cnt[p.sku] = i; const l = el('label', '', 'count'); const diff = el('span', '', 'small'); i.oninput = () => { const d2 = (+i.value || 0) - p.stock; diff.textContent = d2 ? (d2 > 0 ? '+' : '') + d2 : ''; diff.className = 'small ' + (d2 < 0 ? 'neg' : d2 > 0 ? 'pos' : ''); }; l.append(el('span', label(p).replace(' · refill', '').replace(' · new cylinder + gas', ' new')), i, diff); sg.append(l); } f.append(sg);
  f.append(el('h3', 'Checklist')); const checks = ['Cylinder cage locked', 'Bikes parked and locked', 'No leaking cylinders in stock', 'Cash counted with each rider', 'Tomorrow 5–7 am orders assigned'].map(t => { const l = el('label', '', 'check'), c = inp('checkbox'); l.append(c, el('span', t)); f.append(l); return c; });
  const note = el('textarea'); note.maxLength = 300; note.placeholder = 'Anything to note? e.g. one cylinder short, rider left early'; const upd = inp('checkbox'); upd.checked = true; const ul = el('label', '', 'check'); ul.append(upd, el('span', 'Update stock to my count')); const m = el('p', '', 'msg');
  f.append(lab('Notes', note), ul, el('button', already ? 'Close the day again' : 'Close the day', 'btn'), m);
  f.onsubmit = e => { e.preventDefault(); const n2 = checks.filter(c => c.checked).length; if (n2 < checks.length && !note.value.trim()) { m.textContent = 'Tick every check, or add a note saying why not.'; return; } let sd = 0;
    for (const p of SHOP.products) if (cnt[p.sku]) { const v = +cnt[p.sku].value || 0; sd += v - p.stock; if (upd.checked) p.stock = v; } if (upd.checked) saveShop();
    OPS.closings = (OPS.closings || []).filter(c => c.day !== td); OPS.closings.push({ day: td, at: new Date().toISOString(), by: meStaff()?.name || 'Admin', sales, delivered: done.length, cash, checks: n2, stockDiff: sd, note: note.value.trim() }); audit(`Closed the day ${td}`); saveOps(); toast('Day closed'); drawTab(); };
  b.append(f);
  b.append(el('h3', 'Last 14 closings'), table(['Day', 'Closed', 'By', 'Delivered', 'Sales', 'Cash', 'Stock', 'Notes'], (OPS.closings || []).slice(-14).reverse().map(c => [fmtDay(c.day + 'T12:00'), new Date(c.at).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' }), c.by, String(c.delivered), money(c.sales), money(c.cash), c.stockDiff ? String(c.stockDiff) : 'OK', c.note || '']))); };

/* rider reasons in admin riders tab */
const _admRiders = ADM.riders; ADM.riders = (b, a) => { _admRiders(b, a); const g = el('div', '', 'route-grid'); for (const r of SHOP.riders) { const s = riderSays(r.id), c = el('div', '', 'card pad rd-says'); c.append(el('span', r.name, 'eyebrow')); const tags = el('div', '', 'chips'); s.top.slice(0, 6).forEach(([t, n]) => tags.append(el('span', `${t} · ${n}`, 'chip-btn' + (REASONS.bad.includes(t) ? ' bad' : '')))); c.append(tags); s.notes.slice(0, 2).forEach(o => { const q = el('blockquote', '“' + o.tipNote + '”'); q.append(el('cite', o.name.split(' ')[0])); c.append(q); }); g.append(c); } b.append(el('h3', 'What customers say about each rider'), g);
  const sh = (OPS.shifts || []).slice().sort((x, y) => y.start.localeCompare(x.start)).slice(0, 12); b.append(el('h3', 'Shifts'), table(['Rider', 'Day', 'Started', 'Ended', 'Hours', 'Deliveries'], sh.map(s => [riderName(s.rider), fmtDay(s.start), new Date(s.start).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' }), s.end ? new Date(s.end).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' }) : el('span', 'On shift now', 'chip out_for_delivery'), s.end ? durHM(new Date(s.end) - new Date(s.start)) : durHM(Date.now() - new Date(s.start)), String(s.deliveries ?? riderDone(s.rider, s.start).length)])));
  const fu = (OPS.fuel || []).filter(x => Date.now() - new Date(x.at) < 30 * 864e5); b.append(el('h3', 'Fuel, last 30 days'), table(['Rider', 'Fills', 'Litres', 'Spent', 'Per delivery'], SHOP.riders.map(r => { const l = fu.filter(x => x.rider === r.id), sp = l.reduce((s2, x) => s2 + x.amount, 0), dn = riderDone(r.id, new Date(Date.now() - 30 * 864e5).toISOString()).length; return [r.name, String(l.length), l.reduce((s2, x) => s2 + x.litres, 0).toFixed(1) + ' L', money(sp), dn ? money(Math.round(sp / dn)) : '—']; }))); };

/* ================= init ================= */
(function initMore() {
  $('gate-btn').onclick = () => $('gate-file').click();
  $('gate-file').onchange = async () => { const f = $('gate-file').files[0]; if (!f) return; try { window.GATE_PHOTO = await shrinkPhoto(f); drawGate(); toast('Gate photo added'); } catch { toast('Could not read that photo'); } $('gate-file').value = ''; };
  $('tips').addEventListener('change', () => { $('tipnote-wrap').hidden = !Number(document.querySelector('[name=tip]:checked')?.value || 0); });
  drawPlaces(); drawGate(); slotHint(); initSell();
  const _r = RENDER.order; RENDER.order = (...x) => { if (_r) _r(...x); drawPlaces(); slotHint(); };
})();
