'use strict';
/* ================= promotions ================= */
const promoLive = p => p.active && (!p.start || p.start <= today()) && (!p.end || p.end >= today()) && (!p.limit || (p.used || 0) < p.limit);
const livePromos = () => SHOP.promos.filter(promoLive);
const giftPhoto = g => g?.photo || (/lighter/i.test(g?.gift || '') ? 'img/gift-lighter.jpg' : '');
function giftTag(text, g) { const p = el('p', '', 'ribbon gift-rb'); const src = giftPhoto(g); if (src) { const i = el('img'); i.src = src; i.alt = ''; p.append(i); } p.append(document.createTextNode(text)); return p; }
const giftFor = brand => livePromos().find(p => p.type === 'gift' && (!p.brand || p.brand === brand));
const myOrders = () => store.get('gf_orders', []);
const getAcct = () => store.get('gf_account', null);
const refCodeOf = a => a ? (a.name.split(' ')[0].replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 8) + a.phone.slice(-3)) : '';
const stampCount = () => myOrders().filter(o => o.sku).length;

function renderPromoBar() {
  const ps = livePromos(); const bar = $('promo-bar'); bar.replaceChildren();
  if (!ps.length) { bar.hidden = true; return; }
  bar.hidden = false; let i = 0;
  const show = () => { const p = ps[i++ % ps.length]; bar.replaceChildren(el('b', T('Offer', 'Ofa') + ' · '), document.createTextNode(p.title + ' ')); const a = link(T('Order now →', 'Agiza →'), '#order', ''); bar.append(a); };
  show(); clearInterval(bar._t); if (ps.length > 1) bar._t = setInterval(show, 5000);
}

/* ================= home ================= */
function renderHome() {
  const fees = Object.values(SHOP.zones), six = SHOP.products.filter(p => p.size === '6 kg' && p.kind === 'refill');
  $('h-brands').textContent = brands().length; $('h-zones').textContent = fees.length; $('h-fast').textContent = S().emergencyMins + ' min';
  $('h-price').textContent = money(Math.min(...six.map(p => p.price))); $('h-fee').textContent = '+ delivery from ' + money(Math.min(...fees));
  $('biz-disc').textContent = S().bizDiscount + '%';
  $('price-note').textContent = `Cylinder exchange prices as at ${S().priceDate}. Delivery is added by area at checkout.`;
  const off = $('home-offers'); off.replaceChildren();
  const ps = livePromos().slice(0, 2);
  for (const p of ps) { const c = el('a', '', 'offer'); c.href = p.type === 'code' ? '#offers' : '#order'; c.style.textDecoration = 'none';
    const t = el('div'); t.append(el('div', p.type === 'gift' ? T('Free gift', 'Zawadi bure') : p.type === 'delivery' ? T('Free delivery', 'Usafiri bure') : T('Promo code', 'Nambari ya ofa'), 'tag'), el('h3', p.title));
    const b = el('p', p.end ? 'Until ' + fmtDay(p.end + 'T12:00') : ''); c.append(t, b);
    if (p.type === 'gift' && p.brand) { const im = cylImg(p.brand, '6 kg'); im.classList.add('offer-ill'); c.append(im); const gs = giftPhoto(p); if (gs) { const gi = el('img', '', 'offer-gift'); gi.src = gs; gi.alt = p.gift; c.append(gi); } }
    off.append(c); }
  const l = el('a', '', 'offer'); l.href = '#offers'; l.style.textDecoration = 'none';
  const lt = el('div'); lt.append(el('div', 'Moto Rewards', 'tag'), el('h3', T('Points on every kilo, on your number', 'Pointi kwa kila kilo, kwenye nambari yako'))); l.append(lt, el('p', T('Reorder before you run out for bonus points', 'Agiza kabla haijaisha upate bonasi'))); off.append(l);
  const box = $('home-prices'); box.replaceChildren();
  for (const b of brands()) { const p6 = SHOP.products.find(p => p.brand === b && p.size === '6 kg' && p.kind === 'refill'), p13 = SHOP.products.find(p => p.brand === b && p.size === '13 kg' && p.kind === 'refill'); if (!p6 && !p13) continue;
    const c = el('a', '', 'card pc'); c.href = '#order'; c.style.textDecoration = 'none'; c.onclick = () => { CART.kind = 'refill'; CART.brand = b; CART.size = '6 kg'; CART.sku = null; };
    const top = el('div', '', 'pc-top'); top.append(cylImg(b, '6 kg'), cylImg(b, '13 kg'));
    const body = el('div', '', 'pc-body'), r = el('div', '', 'pc-row'); r.append(el('span', '13 kg refill'), el('strong', p13 ? money(p13.price) : '—'));
    body.append(el('h3', b), el('span', '6 kg refill', 'small'), el('div', p6 ? money(p6.price) : '—', 'big'), r);
    const g = giftFor(b); if (g) body.append(el('span', '+ ' + g.gift + ' free', 'ribbon'));
    c.append(top, body); box.append(c); }
}

/* ================= order state + pricing ================= */
const CART = store.get('gf_cart', { kind: 'refill', brand: 'K-Gas', size: '6 kg', sku: 'kgas-6', addons: {} });
CART.addons = CART.addons || {};
const saveCart = () => store.set('gf_cart', { kind: CART.kind, brand: CART.brand, size: CART.size, sku: CART.sku, addons: CART.addons });
let APPLIED_CODE = '';

function quote() {
  const q = Number($('qty').value) || 1, zone = $('zone').value, p = CART.kind === 'none' ? null : P(CART.sku);
  const L = [], D = [], notes = [];
  let sub = 0;
  if (p) { L.push([`${label(p)} × ${q}`, p.price * q]); sub += p.price * q; }
  const swap = p && p.kind === 'refill' && $('swap').checked && $('swap-from').value && $('swap-from').value !== p.brand;
  if (swap) { L.push([`Brand swap (${$('swap-from').value} → ${p.brand}) × ${q}`, S().swapFee * q]); sub += S().swapFee * q; }
  for (const [id, n] of Object.entries(CART.addons)) { const a = SHOP.accessories.find(x => x.id === id); if (a && n > 0) { L.push([`${a.name} × ${n}`, a.price * n]); sub += a.price * n; } }
  const mo = moto(), jiko = mo.tier.k === 'Jiko Master';
  if ($('safety').checked) { L.push(['Safety check at the door' + (jiko ? ' (free for Jiko Master)' : ''), jiko ? 0 : S().safetyFee]); sub += jiko ? 0 : S().safetyFee; }
  const tradeIn = $('tradein').checked; 
  /* delivery */
  let fee = SHOP.zones[zone] || 0; const feeBase = fee;
  const wd = new Date().getDay(), cyl = p ? q : 0;
  const free = livePromos().find(x => x.type === 'delivery' && (!x.zone || x.zone === zone) && (x.weekday == null || x.weekday === wd) && (!x.minQty || cyl >= x.minQty));
  const wcode = APPLIED_CODE.startsWith('WIN-') ? rewardFor(APPLIED_CODE) : null;
  if (free) { fee = 0; notes.push(free.title); }
  else if (mo.tier.k !== 'Cheche' && firstThisMonth()) { fee = 0; notes.push(`Moto Rewards: your first delivery this month is free (${mo.tier.k})`); }
  else if (wcode?.kind === 'FREE') { fee = 0; notes.push('Scratch-card reward: free delivery'); }
  const grp = ($('group-code').value || '').trim().toUpperCase();
  if (fee && /^GRP-[A-Z0-9]{4}$/.test(grp)) { const cut = Math.round(fee * S().groupDiscount / 100); D.push([`Neighbour group delivery (−${S().groupDiscount}%)`, cut]); notes.push('Group discount confirmed once ' + S().groupMin + ' homes join'); }
  const emergency = document.querySelector('[name=speed]:checked')?.value === 'emergency';
  L.push([`Delivery · ${zone}` + (free ? ' (free)' : ''), fee]);
  if (emergency) L.push([`Gas imeisha now · within ${S().emergencyMins} min`, S().emergencyFee]);
  const tip = Number(document.querySelector('[name=tip]:checked')?.value || 0); if (tip) L.push(['Tip for your rider', tip]);
  /* codes */
  const gross = sub + fee + (emergency ? S().emergencyFee : 0) + tip;
  if (tradeIn) D.push(['Trade-in: old burner or regulator', S().tradeIn]);
  let codeMsg = '';
  if (APPLIED_CODE) {
    const pc = livePromos().find(x => x.type === 'code' && x.code === APPLIED_CODE);
    const acct = getAcct(), own = refCodeOf(acct);
    if (APPLIED_CODE.startsWith('WIN-')) { if (!wcode) codeMsg = 'That reward code is used or not on this phone.'; else if (wcode.kind === '50' || wcode.kind === '100') D.push(['Scratch-card reward', Number(wcode.kind)]); else if (wcode.kind === 'LIGHTER') notes.push('Scratch-card reward: free gas lighter'); }
    else if (pc) {
      if (pc.min && sub < pc.min) codeMsg = `${pc.code} needs an order of ${money(pc.min)} or more.`;
      else if (pc.kind && (!p || p.kind !== pc.kind)) codeMsg = `${pc.code} is for ${kindName(pc.kind).toLowerCase()} orders.`;
      else D.push([`Code ${pc.code}`, pc.amount ? pc.amount : Math.round((p ? p.price * q : sub) * pc.percent / 100)]);
    } else if (/^[A-Z]{2,8}\d{3}$/.test(APPLIED_CODE)) {
      if (APPLIED_CODE === own) codeMsg = 'That is your own referral code. Share it with a neighbour instead.';
      else if (myOrders().length) codeMsg = 'Referral codes are for a first order.';
      else D.push([`Neighbour referral ${APPLIED_CODE}`, S().referral]);
    } else codeMsg = 'That code is not valid or has ended.';
  }
  /* Moto points */
  let ptsUsed = 0; if ($('use-pts')?.checked) { const blocks = Math.floor(mo.balance / S().redeemPts), before = D.reduce((a, x) => a + x[1], 0), room = Math.max(0, gross - before); const n = Math.min(blocks, Math.floor(room / S().redeemKsh)); if (n > 0) { ptsUsed = n * S().redeemPts; D.push([`Moto points (${ptsUsed} pts)`, n * S().redeemKsh]); } }
  const disc = D.reduce((a, x) => a + x[1], 0);
  let gift = p ? giftFor(p.brand) : null; if (!gift && wcode?.kind === 'LIGHTER') gift = { gift: 'Gas lighter' };
  return { mo, tip, tradeIn, ptsUsed, wcode, p, q, zone, L, D, sub, fee, feeBase, emergency, swap, gross, disc, total: Math.max(0, gross - disc), gift, notes, codeMsg, grp: D.some(x => x[0].startsWith('Neighbour group')) ? grp : '' };
}

/* ================= order page ================= */
function segs() {
  const kind = CART.kind; $$('#seg-kind button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === kind)));
  $('gas-pick').hidden = kind === 'none';
  if (kind !== 'none') {
    const pool = SHOP.products.filter(p => p.kind === kind);
    const bs = [...new Set(pool.map(p => p.brand))]; if (!bs.includes(CART.brand)) CART.brand = bs[0];
    $('brand-q').textContent = kind === 'refill' ? T('Which brand do you want?', 'Unataka chapa gani?') : T('Brand', 'Chapa');
    $('seg-brand').replaceChildren(...bs.map(b => { const x = btn(b, ''); x.setAttribute('aria-pressed', String(b === CART.brand)); x.onclick = () => { CART.brand = b; CART.sku = null; segs(); }; return x; }));
    const sizes = [...new Set(pool.filter(p => p.brand === CART.brand).map(p => p.size))]; if (!sizes.includes(CART.size)) CART.size = sizes[0];
    $('seg-size').replaceChildren(...sizes.map(s => { const x = btn(s, ''); x.setAttribute('aria-pressed', String(s === CART.size)); x.onclick = () => { CART.size = s; CART.sku = null; segs(); }; return x; }));
    const list = pool.filter(p => p.brand === CART.brand);
    if (!CART.sku || !list.some(p => p.sku === CART.sku && p.stock > 0)) CART.sku = (list.find(p => p.size === CART.size && p.stock > 0) || list.find(p => p.stock > 0))?.sku || null;
    const g = $('products'); g.replaceChildren();
    for (const p of list) { const b = el('button', '', 'product'); b.type = 'button'; b.disabled = !p.stock; b.setAttribute('aria-pressed', String(p.sku === CART.sku));
      const pv = el('div', '', 'pv'); pv.append(cylImg(p.brand, p.size)); const pb = el('div', '', 'pb'); const low = p.stock && p.stock <= p.low;
      pb.append(el('span', `${p.brand} · ${p.size}`, 'kind'), el('strong', money(p.price)), el('span', !p.stock ? T('Out of stock', 'Imeisha') : low ? T('Only ', 'Zimebaki ') + p.stock + T(' left', '') : T('In stock', 'Ipo'), 'av' + (low || !p.stock ? ' low' : '')));
      b.append(pv, pb); const gf = giftFor(p.brand); if (gf) b.append(el('span', '+ ' + gf.gift, 'gift')); if (p.kind === 'new') b.append(el('span', T('New', 'Mpya'), 'newtag'));
      b.onclick = () => { CART.sku = p.sku; CART.size = p.size; segs(); }; g.append(b); }
    $('swap-wrap').hidden = kind !== 'refill';
    $('swap-note').textContent = ` Swap fee ${money(S().swapFee)} per cylinder. We take your old brand's empty in exchange.`;
    const sf = $('swap-from'), v = sf.value; sf.replaceChildren(...brands().filter(b => b !== CART.brand).map(b => opt(b, b))); if ([...sf.options].some(o => o.value === v)) sf.value = v;
    $('swap-from-wrap').hidden = !$('swap').checked || kind !== 'refill';
  }
  saveCart(); renderAddons(); summary();
}
function renderAddons() {
  const box = $('addons'); box.replaceChildren();
  for (const a of SHOP.accessories) { const n = CART.addons[a.id] || 0; const b = el('button', '', 'addon'); b.type = 'button'; b.setAttribute('aria-pressed', String(n > 0)); b.disabled = !a.stock;
    b.append(accImg(a), el('span', a.name), el('b', money(a.price) + (n > 1 ? ` × ${n}` : '')));
    b.onclick = () => { CART.addons[a.id] = n > 0 ? 0 : 1; saveCart(); renderAddons(); summary(); }; box.append(b); }
}
function summary() {
  const s = $('sum'); s.replaceChildren(); const r = quote();
  s.append(el('h2', T('Summary', 'Muhtasari')));
  if (!r.p && CART.kind !== 'none') { s.append(el('p', 'This cylinder is out of stock. Try another size or brand.', 'small')); $('place').disabled = true; return; }
  if (CART.kind === 'none' && !Object.values(CART.addons).some(n => n > 0)) { s.append(el('p', 'Pick at least one accessory in step 2.', 'small')); $('place').disabled = true; return; }
  for (const [a, v] of r.L) s.append(line(a, money(v)));
  for (const [a, v] of r.D) s.append(line(a, '−' + money(v), 'disc'));
  s.append(line(T('Total to pay', 'Jumla'), money(r.total), 'total'));
  if (r.gift) s.append(giftTag(`${r.gift.gift} free with ${r.p.brand}`, r.gift));
  for (const n of r.notes) s.append(el('p', n, 'small'));
  const over = r.p && r.q > r.p.stock; $('place').disabled = !!over; if (over) s.append(el('p', `Only ${r.p.stock} in stock.`, 'msg'));
  $('code-msg').textContent = r.codeMsg; $('code-msg').className = 'msg' + (APPLIED_CODE && !r.codeMsg ? ' ok' : ''); if (APPLIED_CODE && !r.codeMsg) $('code-msg').textContent = 'Code applied.';
  const sb = $('stamp-box'), was = $('use-pts')?.checked; sb.replaceChildren(); sb.append(motoCard(true));
  if (r.p) sb.append(el('p', `This order earns about ${Math.round(kgOf({ size: r.p.size, qty: r.q }) * S().ptsPerKg) + (gasStatus()?.left > 0 ? S().earlyBonus : 0)} points once delivered.`, 'small'));
  if (r.mo.balance >= S().redeemPts) { const l2 = el('label', '', 'check'), cb = inp('checkbox'); cb.id = 'use-pts'; cb.checked = !!was; cb.onchange = summary; l2.append(cb, document.createTextNode(` Use my points: every ${S().redeemPts} points = ${money(S().redeemKsh)} off`)); sb.append(l2); }
  $('sum-foot').textContent = `Prices as at ${S().priceDate}. Stock is confirmed on WhatsApp before dispatch. Never share your M-Pesa PIN.`;
  $('mb-item').textContent = r.p ? `${r.p.brand} ${r.p.size} × ${r.q}` : 'Accessories'; $('mb-total').textContent = money(r.total);
}
function pamojaNames() { const n = Number($('pamoja-n').value), box = $('pamoja-names'), old = [...box.querySelectorAll('input')].map(i => i.value); box.replaceChildren();
  for (let i = 1; i < n; i++) box.append(lab(`Person ${i + 1} name`, inp('text', { maxLength: 40, value: old[i - 1] || '', placeholder: 'e.g. Achieng' }))); }

function initOrder() {
  $$('#seg-kind button').forEach(b => b.onclick = () => { CART.kind = b.dataset.v; CART.sku = null; segs(); });
  ['zone', 'qty', 'swap-from'].forEach(i => $(i).addEventListener('change', summary));
  $('swap').addEventListener('change', segs); $('safety').addEventListener('change', summary);
  $$('[name=speed]').forEach(r => r.addEventListener('change', () => { $('slot-wrap').hidden = r.value === 'emergency' && r.checked; summary(); }));
  $$('[name=pay]').forEach(r => r.addEventListener('change', () => { $('pamoja-box').hidden = document.querySelector('[name=pay]:checked').value !== 'Lipa Pamoja'; summary(); }));
  $('pamoja-n').addEventListener('change', pamojaNames); pamojaNames();
  $('code-apply').onclick = () => { APPLIED_CODE = $('code').value.trim().toUpperCase(); summary(); };
  $('group-code').addEventListener('input', () => { $('group-cancel').hidden = !$('group-code').value.trim(); summary(); });
  $('group-cancel').onclick = () => { const c = $('group-code').value.trim().toUpperCase(); $('group-code').value = ''; $('group-cancel').hidden = true; const m = $('group-msg'); m.className = 'msg'; m.replaceChildren(document.createTextNode(`Group code ${c} removed from this order. `)); if (/^GRP-/.test(c)) { const a = link('Tell your neighbours', waTo(`Our GasFika neighbour group ${c} is cancelled. Order normally, or start a new group.`), '', true); a.style.color = 'inherit'; m.append(a); } summary(); };
  $('group-new').onclick = () => { const c = 'GRP-' + rid(4); $('group-code').value = c; $('group-cancel').hidden = false; summary();
    const m = $('group-msg'); m.className = 'msg ok'; m.replaceChildren(document.createTextNode(`Group ${c} started. `)); const a = link('Invite neighbours on WhatsApp', waTo(`Let's order gas together from GasFika and save ${S().groupDiscount}% on delivery. Use group code ${c} when you order today.`), '', true); a.style.color = 'inherit'; m.append(a); };
  $('phone').addEventListener('blur', () => { const v = $('phone').value; if (!v) return; const n = normPhone(v); $('phone-msg').textContent = n ? '' : 'Enter a Safaricom or Airtel number, e.g. 0712 345 678.'; if (n) $('phone').value = showPhone(n); });
  $('mb-go').onclick = () => { const bad = [...$('oform').querySelectorAll('[required]')].find(i => i.type === 'checkbox' ? !i.checked : !i.value.trim()); (bad || $('place')).scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  $('bform').addEventListener('submit', budgetFind);
  $('oform').addEventListener('submit', placeOrder);
}
const waTo = t => 'https://wa.me/?text=' + encodeURIComponent(t);
function budgetFind(e) { e.preventDefault(); const out = $('b-out'); out.replaceChildren();
  const b = Number($('b-amount').value), z = $('b-zone').value, k = $('b-kind').value, fee = SHOP.zones[z];
  if (!(b > 0)) { out.append(el('p', 'Enter your budget in shillings.', 'msg')); return; }
  const all = SHOP.products.filter(p => p.kind === k && p.stock > 0).map(p => ({ p, total: p.price + fee })).sort((a, c) => a.total - c.total), fit = all.filter(o => o.total <= b);
  if (!fit.length) { const n = all[0], d = el('div', '', 'note'); d.append(el('strong', n ? `The lowest delivered price is ${money(n.total)} (${n.p.brand} ${n.p.size}). You need ${money(n.total - b)} more. ` : 'Nothing in stock for this option. '), link('Save for it with Lipa Pole Pole →', '#pole-pole', '')); out.append(d); return; }
  const g = el('div', '', 'bcards');
  for (const o of fit) { const c = el('div', '', 'bcard'); c.append(el('strong', `${o.p.brand} · ${o.p.size}`), el('div', money(o.total), 'big'), el('span', `${money(b - o.total)} left in your budget`, 'small'), btn('Choose this', 'btn dark sm', () => { CART.kind = k; CART.brand = o.p.brand; CART.size = o.p.size; CART.sku = o.p.sku; $('zone').value = z; segs(); $('budget').open = false; })); g.append(c); }
  out.append(g); }

function placeOrder(e) {
  e.preventDefault(); const f = e.currentTarget, m = $('omsg'); m.textContent = ''; const r = quote();
  if (!r.p && CART.kind !== 'none') { m.textContent = 'Choose a cylinder that is in stock.'; return; }
  const ph = normPhone(f.phone.value); if (!ph) { m.textContent = 'Enter a valid mobile number, e.g. 0712 345 678.'; f.phone.focus(); return; }
  if (f.name.value.trim().length < 2) { m.textContent = 'Enter your name.'; f.name.focus(); return; }
  if (!f.estate.value.trim()) { m.textContent = 'Tell us your estate, apartment or building.'; f.estate.focus(); return; }
  if (!$('terms').checked) { m.textContent = 'Please confirm your details to continue.'; return; }
  const pay = document.querySelector('[name=pay]:checked').value, now = new Date();
  const id = 'GF-' + String(now.getFullYear()).slice(2) + pad(now.getMonth() + 1) + pad(now.getDate()) + '-' + rid(4);
  const o = { id, created: now.toISOString(), sku: r.p?.sku || null, item: r.p ? label(r.p) : 'Accessories', brand: r.p?.brand, size: r.p?.size, qty: r.p ? r.q : 0,
    lines: r.L.map(x => [x[0], x[1]]), discounts: r.D.map(x => [x[0], x[1]]), total: r.total, fee: r.fee, zone: r.zone, estate: f.estate.value.trim(), house: f.house.value.trim(), landmark: f.landmark.value.trim(),
    slot: r.emergency ? 'Gas imeisha now · within ' + S().emergencyMins + ' min' : f.slot.value, emergency: r.emergency, name: f.name.value.trim(), phone: ph, pay, note: f.note.value.trim(),
    gift: r.gift?.gift || '', code: APPLIED_CODE && !r.codeMsg ? APPLIED_CODE : '', group: r.grp, swapFrom: r.swap ? $('swap-from').value : '', safety: $('safety').checked,
    addons: Object.fromEntries(Object.entries(CART.addons).filter(([, n]) => n > 0)), pin: pin4(), sent: false, status: 'pending',
    tip: r.tip, tradeIn: r.tradeIn, pointsUsed: r.ptsUsed, early: !!(r.p && gasStatus()?.left > 0), tierAt: r.mo.tier.k };
  if ($('is-gift').checked) { const gp = normPhone($('g-phone').value); if (!$('g-name').value.trim() || !gp) { m.textContent = 'Add the name and phone number of the person receiving the gift.'; return; } o.giftTo = { name: $('g-name').value.trim(), phone: gp, msg: $('g-msg').value.trim(), from: o.name }; }
  if (r.wcode) { const rw = myRewards(), x = rw.find(z => z.code === r.wcode.code); if (x) { x.used = true; store.set('gf_rewards', rw); } }
  if (pay === 'Lipa Pamoja') { const n = Number($('pamoja-n').value), names = [f.name.value.trim(), ...[...$('pamoja-names').querySelectorAll('input')].map((x, i) => x.value.trim() || 'Person ' + (i + 2))];
    const each = Math.floor(o.total / n); o.pamoja = names.map((nm, i) => ({ name: nm, amount: i === 0 ? o.total - each * (n - 1) : each, paid: false, mpesa: '' })); }
  if (typeof extendOrder === 'function') extendOrder(o, r, f);
  const list = myOrders(); list.unshift(o); store.set('gf_orders', list.slice(0, 50));
  if (r.p) for (let i = 0; i < r.q; i++) addLog({ date: today(), brand: r.p.brand, size: r.p.size, price: r.p.price, from: 'GasFika', order: id });
  opsAddWebOrder(o);
  CART.addons = {}; saveCart(); APPLIED_CODE = ''; $('code').value = ''; $('group-code').value = '';
  window.LAST_ORDER = o; f.reset(); prefill(); location.hash = 'sent';
}
function orderText(o) {
  return ['Hello GasFika, I would like to order.', 'Order: ' + o.id, ...o.lines.map(([a, v]) => `• ${a}: ${money(v)}`), ...o.discounts.map(([a, v]) => `• ${a}: −${money(v)}`), o.gift ? '• Free gift: ' + o.gift : '',
    o.swapFrom ? 'My empty cylinder: ' + o.swapFrom : (o.sku && P(o.sku)?.kind === 'refill' ? 'My empty cylinder: ' + o.brand + ' ' + o.size : ''), 'TOTAL: ' + money(o.total),
    'Area: ' + o.zone, 'Address: ' + [o.estate, o.house, o.landmark].filter(Boolean).join(', '), 'When: ' + o.slot, 'Name: ' + o.name, 'Phone: ' + showPhone(o.phone), 'Payment: ' + o.pay + (o.pamoja ? ` (split ${o.pamoja.length} ways)` : ''), o.giftTo ? `GIFT for ${o.giftTo.name}, ${showPhone(o.giftTo.phone)}${o.giftTo.msg ? ' · message: ' + o.giftTo.msg : ''}` : '', o.pointsUsed ? 'Moto points used: ' + o.pointsUsed : '', o.wantPoints ? 'Please use my Moto points on this order.' : '', o.group ? 'Neighbour group: ' + o.group : '', o.note ? 'Note: ' + o.note : ''].filter(Boolean).join('\n');
}
function payBox(total, extra) { const b = el('div', '', 'paybox'); b.append(el('strong', 'Paying by M-Pesa'), el('div', S().till, 'till'), el('span', 'Buy Goods Till · GasFika', 'small')); const ol = el('ol');
  for (const s of ['M-Pesa → Lipa na M-Pesa → Buy Goods and Services', 'Till number ' + S().till, 'Amount: ' + money(total), 'Enter your PIN. Check the name shown is GasFika', extra].filter(Boolean)) ol.append(el('li', s)); b.append(ol); return b; }
function pinBox(pin) { const w = el('div'); w.append(el('strong', T('Your delivery code', 'Nambari yako ya kupokea'))); const pc = el('div', '', 'pcode'); for (const d of pin) pc.append(el('span', d)); w.append(pc, el('p', 'Give this code to the rider only when you have checked the cylinder. It confirms the delivery.', 'small')); return w; }
function markSent(id) { const l = myOrders(), x = l.find(i => i.id === id); if (x && !x.sent) { x.sent = true; store.set('gf_orders', l); } }
RENDER.sent = () => { const o = window.LAST_ORDER, box = $('sent-body'); if (!o) return; box.replaceChildren(); const c = el('div', '', 'card pad');
  const top = el('div', '', 'done-top'), tt = el('div'); top.append(el('div', '✓', 'tick')); tt.append(el('span', 'Order ' + o.id, 'eyebrow'), el('h2', T('Order received', 'Oda imepokelewa'))); tt.lastChild.style.margin = '0'; top.append(tt); c.append(top);
  c.append(el('p', "We have sent your order to the shop. We will call or WhatsApp you to confirm stock and your rider, usually within 10 minutes.", 'muted'));
  { const st = el('p', 'Sending to the shop…', 'relay-status wait'); st.id = 'relay-status'; c.append(st); setTimeout(() => typeof relayStatus === 'function' && relayStatus(), 50); }
  for (const [a, v] of o.lines) c.append(line(a, money(v))); for (const [a, v] of o.discounts) c.append(line(a, '−' + money(v), 'disc')); c.append(line('Total', money(o.total), 'total'));
  if (o.gift) c.append(giftTag('Free gift: ' + o.gift, { gift: o.gift }));
  c.append(line('Deliver to', [o.estate, o.house, o.landmark].filter(Boolean).join(', ')), line('When', o.slot));
  const pb = el('div'); pb.style.marginTop = '20px'; pb.append(pinBox(o.pin)); c.append(pb);
  if (o.pamoja) c.append(pamojaBox(o)); else if (o.pay.startsWith('M-Pesa')) c.append(payBox(o.total, o.pay === 'M-Pesa now' ? 'Wait for our stock confirmation, then pay and send us the M-Pesa message' : 'Pay when the rider hands over the cylinder'));
  if (o.giftTo) { const gb = el('div', '', 'giftcard'); gb.append(el('span', '🎁 Gift for ' + o.giftTo.name, 'eyebrow'), el('p', 'Let them know their gas is on the way.'), link('Send gift message on WhatsApp', 'https://wa.me/254' + o.giftTo.phone.slice(1) + '?text=' + encodeURIComponent(giftShareText(o)), 'btn light', true)); c.append(gb); }
  if (o.sku) c.append(scratchCard(o));
  { const h = el('div', '', 'note relay-help'), p2 = el('p', 'Forward your order on WhatsApp or SMS, or call us on ', 'small'); p2.append(waNum()); h.append(el('strong', 'No reply after 10 minutes?'), p2);
    const ha = el('div', '', 'acts'); ha.append(link('Forward on WhatsApp', waLink(orderText(o)), 'btn wa sm', true), link('Send by SMS', 'sms:+' + S().wa + '?body=' + encodeURIComponent(orderText(o)), 'btn ghost sm'), link('Call us', 'tel:+' + S().wa, 'btn ghost sm')); h.append(ha); c.append(h); }
  const acts = el('div', '', 'acts'); acts.style.marginTop = '20px'; acts.append(btn('Download order PDF', 'btn dark', () => receiptPDF(o)), link('View my orders', '#track', 'btn ghost'), link('Order something else', '#order', 'btn ghost')); c.append(acts); box.append(c); };

/* ================= Lipa Pamoja ================= */
function pamojaBox(o) {
  const b = el('div', '', 'paybox'); const paid = o.pamoja.filter(s => s.paid).reduce((a, s) => a + s.amount, 0), n = o.pamoja.filter(s => s.paid).length;
  b.append(el('strong', `Lipa Pamoja · ${n} of ${o.pamoja.length} paid · ${money(o.total - paid)} left`)); const pr = el('div', '', 'progress'), sp = el('span'); sp.style.width = Math.round(paid / o.total * 100) + '%'; pr.append(sp); b.append(pr);
  b.append(el('p', `Each person pays their share to Till ${S().till}. We dispatch once everyone has paid.`, 'small'));
  const list = el('div', '', 'shares');
  o.pamoja.forEach((s, i) => { const r = el('div', '', 'share'); const t = el('div'); t.append(el('strong', s.name), el('div', money(s.amount) + (s.paid ? ' · paid ' + (s.mpesa || '') : ''), 'small')); r.append(t);
    if (s.paid) r.append(el('span', 'Paid', 'pill'), el('span'));
    else { r.append(link('Send share', waTo(`Hi ${s.name}, your share of our GasFika gas order ${o.id} is ${money(s.amount)}. Pay to Buy Goods Till ${S().till} (GasFika), then send me the M-Pesa message. Thanks!`), 'btn wa sm', true));
      r.append(btn('Mark paid', 'btn ghost sm', () => prompt0(r, o.id, i))); }
    list.append(r); });
  b.append(list); return b;
}
function prompt0(row, orderId, idx) { /* inline M-Pesa code entry, no browser dialogs */
  if (row.querySelector('form')) return; const f = el('form', '', 'codebox'); f.style.gridColumn = '1/-1'; const i = inp('text', { maxLength: 12, placeholder: 'M-Pesa code, e.g. SLK4H7XQ2P', required: true }); i.style.textTransform = 'uppercase';
  f.append(lab('M-Pesa code', i), el('button', 'Save', 'btn dark')); row.append(f);
  f.onsubmit = ev => { ev.preventDefault(); const c = i.value.trim().toUpperCase(); if (!/^[A-Z0-9]{10}$/.test(c)) { i.setCustomValidity('Enter the 10-character code'); i.reportValidity(); i.setCustomValidity(''); return; }
    const l = myOrders(), o = l.find(x => x.id === orderId); if (!o || !o.pamoja) return;
    const s = o.pamoja[idx]; s.paid = true; s.mpesa = c; store.set('gf_orders', l); opsSyncPamoja(o); toast('Payment recorded. Send it to GasFika to confirm.'); RENDER.track(); };
}

/* ================= my orders / track ================= */
const STAGES = [['Sent', 'Imetumwa'], ['Confirmed', 'Imethibitishwa'], ['On the way', 'Njiani'], ['Delivered', 'Imefika']];
function stageOf(o) { const s = (o.status === 'delivered' || opsFind(o.id)?.customerConfirmed) && opsStatus(o.id) !== 'cancelled' ? 'delivered' : opsStatus(o.id) || o.status; return { pending: o.sent ? 1 : 0, confirmed: 2, out_for_delivery: 3, delivered: 4, cancelled: -1 }[s] ?? (o.sent ? 1 : 0); }
function trackCard(o) {
  const c = el('div', '', 'card pad'); const h = el('div', '', 'line'); h.style.margin = '0'; const t = el('div'); t.append(el('span', o.id + ' · ' + fmtDate(o.created), 'eyebrow'), el('h3', o.item + (o.qty ? ' × ' + o.qty : '')));
  const st = stageOf(o); h.append(t, el('span', st === -1 ? 'Cancelled' : st === 0 ? 'Sending to the shop' : T(STAGES[st - 1][0], STAGES[st - 1][1]), 'pill' + (st === 0 ? ' warn' : st === -1 ? ' grey' : st === 4 ? '' : ' dark'))); c.append(h);
  c.append(line('Total', money(o.total)), line('Deliver to', o.zone + ' · ' + o.estate), line('When', o.slot));
  if (st >= 0) { const tl = el('ol', '', 'tl'); STAGES.forEach((s, i) => tl.append(el('li', T(s[0], s[1]), i < st ? 'on' : ''))); c.append(tl); }
  if (st > 0 && st < 4) c.append(pinBox(o.pin));
  if (o.pamoja) c.append(pamojaBox(o));
  if (st === 0) { c.append(el('p', navigator.onLine ? 'Your order is on its way to the shop.' : 'No internet. Your order sends by itself when you are back online.', 'small')); const a = link('No reply? Forward on WhatsApp', waLink(orderText(o)), 'btn ghost sm', true); c.append(a); }
  else if (st > 0 && st < 4) { const acts = el('div', '', 'acts'); acts.style.marginTop = '12px'; acts.append(link('Ask about this order', waLink('Hello GasFika, checking on order ' + o.id), 'btn ghost sm', true), btn("I've received it", 'btn dark sm', () => { setLocal(o.id, { status: 'delivered', gotAt: new Date().toISOString() }); opsMarkDelivered(o.id); if (typeof relaySend === 'function') relaySend('got', { id: o.id, _t: Date.now() }, `Received ${o.id}`, `${o.name} says the order has arrived`, { tags: 'white_check_mark', prio: '2' }); toast('Thank you. We have told the shop you received it.'); RENDER.track(); })); c.append(acts); }
  if (st === 4) c.append(rateBox(o));
  const pd = btn(st === 4 ? 'Download receipt (PDF)' : 'Download order (PDF)', 'btn ghost sm', () => receiptPDF(o)); pd.style.marginTop = '12px'; c.append(pd);
  return c;
}
function setLocal(id, patch) { const l = myOrders(), x = l.find(i => i.id === id); if (x) { Object.assign(x, patch); store.set('gf_orders', l); } }
function rateBox(o) {
  const w = el('div'); w.style.marginTop = '14px';
  if (o.rating) { w.append(el('p', `You rated this delivery ${'★'.repeat(o.rating)}${'☆'.repeat(5 - o.rating)}${o.comment ? ' · “' + o.comment + '”' : ''}`, 'small')); return w; }
  w.append(el('strong', T('How was your delivery?', 'Ulipendaje huduma?'))); const s = el('div', '', 'stars'); let val = 0;
  const paint = () => [...s.children].forEach((b, i) => b.classList.toggle('on', i < val));
  for (let i = 1; i <= 5; i++) { const b = btn('★', ''); b.setAttribute('aria-label', i + ' stars'); b.onclick = () => { val = i; paint(); }; s.append(b); }
  const cmt = inp('text', { maxLength: 120, placeholder: 'Anything we should know? (optional)' });
  w.append(s, cmt, btn('Send rating', 'btn dark sm', () => { if (!val) { toast('Tap the stars to rate'); return; } setLocal(o.id, { rating: val, comment: cmt.value.trim() }); opsRate(o.id, val, cmt.value.trim()); toast('Thank you for your rating'); RENDER.track(); }));
  w.lastChild.style.marginTop = '10px'; return w;
}
RENDER.track = (filter = '') => { const l = myOrders().filter(o => !filter || o.id.toLowerCase().includes(String(filter).toLowerCase())); const box = $('tlist'); box.replaceChildren();
  if (!l.length) { const e = el('div', '', 'card pad'); e.style.textAlign = 'center'; e.append(el('h3', filter ? 'No order with that number on this phone' : 'No orders on this phone yet'), el('p', filter ? 'If you ordered from another phone, message us with your order number.' : 'Order your gas and it will show here.', 'small'), link(filter ? 'Message GasFika' : 'Order gas →', filter ? waLink('Hello GasFika, checking on order ' + filter) : '#order', 'btn', !!filter)); box.append(e); return; }
  for (const o of l) box.append(trackCard(o)); };

/* ================= accessories page ================= */
RENDER.accessories = () => { const g = $('acc-grid'); g.replaceChildren();
  for (const a of SHOP.accessories) { const c = el('div', '', 'card acc rv in'), ph = el('div', '', 'ph'); ph.append(accImg(a)); const bd = el('div', '', 'bd');
    const n = CART.addons[a.id] || 0, q = el('div', '', 'qty');
    const set = v => { CART.addons[a.id] = Math.max(0, Math.min(a.stock, v)); saveCart(); RENDER.accessories(); };
    q.append(btn('−', '', () => set(n - 1)), el('b', String(n)), btn('+', '', () => set(n + 1)));
    bd.append(el('h3', a.name), el('p', a.note, 'small'), el('div', money(a.price), 'big'), el('span', a.stock ? (a.stock < 5 ? `Only ${a.stock} left` : 'In stock') : 'Out of stock', 'small'), n ? q : btn(a.stock ? 'Add to order' : 'Out of stock', 'btn dark', () => set(1)));
    if (!a.stock) bd.lastChild.disabled = true; c.append(ph, bd); g.append(c); }
  const items = Object.entries(CART.addons).filter(([, n]) => n > 0), b = $('basket'); b.hidden = !items.length; b.replaceChildren();
  if (items.length) { const tot = items.reduce((s, [id, n]) => s + (SHOP.accessories.find(x => x.id === id)?.price || 0) * n, 0); const t = el('div'); t.append(el('b', `${items.reduce((s, [, n]) => s + n, 0)} item(s) · ${money(tot)}`), el('div', 'Add gas, or order accessories only. One delivery fee.', 'small')); t.lastChild.style.color = '#cfc7ba';
    b.append(t, link('Continue to order →', '#order', 'btn')); }
};

/* ================= offers page ================= */
RENDER.offers = () => { const box = $('promo-list'); box.replaceChildren(); const wd = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  for (const p of livePromos()) { const c = el('div', '', 'card promo-card'); if (p.type === 'gift' && giftPhoto(p)) { const pr = el('div', '', 'gift-pair'); const ci = cylImg(p.brand, '6 kg'); const gi = el('img'); gi.src = giftPhoto(p); gi.alt = p.gift; pr.append(ci, el('b', '+'), gi); c.append(pr); } c.append(el('span', { gift: 'Free gift', delivery: 'Free delivery', code: 'Promo code' }[p.type], 'kind'), el('h3', p.title));
    const cond = p.type === 'gift' ? `With every ${p.brand} cylinder, any size.` : p.type === 'delivery' ? [p.zone ? 'To ' + p.zone : 'Any area', p.weekday != null ? 'on ' + wd[p.weekday] : '', p.minQty ? `with ${p.minQty}+ cylinders` : ''].filter(Boolean).join(' ') + '.' : [p.amount ? money(p.amount) + ' off' : p.percent + '% off', p.min ? `orders over ${money(p.min)}` : '', p.kind ? `${kindName(p.kind).toLowerCase()} only` : ''].filter(Boolean).join(', ') + '.';
    c.append(el('p', cond, 'muted')); if (p.code) { c.append(el('code', p.code)); c.append(btn('Copy code', 'btn ghost sm', async () => { try { await navigator.clipboard.writeText(p.code); toast('Code copied'); } catch { toast('Select the code to copy'); } })); }
    c.append(el('span', p.end ? 'Ends ' + fmtDay(p.end + 'T12:00') : '', 'small')); box.append(c); }
  if (!box.children.length) box.append(el('p', 'No offers running right now. Check back soon.', 'muted'));
  const lb = $('loy-box'); lb.replaceChildren(motoCard(false)); const m = moto(), tl = el('div', '', 'tiers');
  for (const t of TIERS()) { const d = el('div', '', 'tier' + (t.k === m.tier.k ? ' on' : '')); d.append(el('b', t.k), el('span', t.from ? `From ${t.from} kg` : 'Everyone starts here', 'small'), el('p', t.perk)); tl.append(d); }
  $('loy-tiers').replaceChildren(tl, el('p', `Points are counted on your phone number when an order is delivered, whichever phone or computer you order from: ${S().ptsPerKg} point per kg. ${S().redeemPts} points = ${money(S().redeemKsh)} off. Tick “Use my Moto points” at checkout and the shop takes them off when it confirms your order.`, 'small'));
  const rw = myRewards().filter(x => !x.used); $('rewards-list').replaceChildren(...(rw.length ? rw.map(x => { const r = el('div', '', 'line'); r.append(el('span', x.label), el('strong', x.code)); return r; }) : [el('p', 'Scratch a card after your next order to win rewards.', 'small')]));
  $('pw-box').replaceChildren(priceWatch()); $('lb-box').replaceChildren(leaderboard());
  $('ref-title').textContent = `You both get ${money(S().referral)} off`; const rb = $('ref-body'); rb.replaceChildren(); const a = getAcct();
  if (!a) { rb.append(el('p', 'Create an account to get your personal referral code.', 'muted'), link('Create account', '#signup', 'btn dark')); }
  else { const code = refCodeOf(a); rb.append(el('p', 'Your neighbour enters your code on their first order. You get the same amount off your next order once theirs is delivered.', 'muted'), el('code', code));
    rb.lastChild.style.cssText = 'display:inline-block;font:800 26px "Plus Jakarta Sans";letter-spacing:.06em;background:var(--soft);padding:10px 14px;border-radius:12px;margin:4px 0 14px';
    rb.append(link('Share on WhatsApp', waTo(`I order my cooking gas from GasFika in Juja. Use my code ${code} on your first order for ${money(S().referral)} off.`), 'btn wa', true)); }
};

/* ================= areas ================= */
RENDER.areas = () => { const ul = $('zones'); ul.replaceChildren(); const max = Math.max(...Object.values(SHOP.zones));
  for (const [z, f] of Object.entries(SHOP.zones).sort((a, b) => a[1] - b[1])) { const li = el('li'), bar = el('div', '', 'bar'), s = el('span'); s.style.width = Math.round(f / max * 100) + '%'; bar.append(s); li.append(el('span', z), el('strong', money(f)), bar); ul.append(li); } };
RENDER.home = renderHome;
RENDER.order = () => { segs(); prefill(); $('group-note').textContent = `Start a group and share the code. When ${S().groupMin} or more homes in your area order the same day, everyone saves ${S().groupDiscount}% on delivery. We confirm the group on WhatsApp.`;
  $('emg-fee').textContent = '+' + money(S().emergencyFee); $('emg-note').textContent = `Priority delivery within about ${S().emergencyMins} minutes`; $('safety-fee').textContent = '+' + money(S().safetyFee); };
