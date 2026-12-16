'use strict';
/* ================= rider app ================= */
for (const r of SHOP.riders) if (!r.pin && !r.sha && !r.salt) { const d = DEFAULT_SHOP.riders.find(x => x.id === r.id); if (d?.pin) r.pin = d.pin; }
const riderSess = { get() { try { const v = JSON.parse(sessionStorage.getItem('gf_rider') || 'null'); return v && Date.now() - v.t < 12 * 36e5 ? v.id : null; } catch { return window._rider || null; } }, set(id) { try { sessionStorage.setItem('gf_rider', JSON.stringify({ id, t: Date.now() })); } catch { window._rider = id; } }, end() { try { sessionStorage.removeItem('gf_rider'); } catch {} window._rider = null; } };
let RTAB = 'jobs';
RENDER.rider = () => { const id = riderSess.get(), r = SHOP.riders.find(x => x.id === id); $('rd-login').hidden = !!r; $('rd-app').hidden = !r; if (!r) return; if (r.mustChange) { mustChangeBox($('rd-app'), 'rider', async v => { setSecret(r, await makeSecret(v)); r.mustChange = false; saveShop(); logAudit({ who: r.name, what: 'Rider set own PIN' }); saveOps(); toast('PIN saved'); RENDER.rider(); }, normPhone(r.phone)); return; } drawRider(r); };
function initRider() {
  $('rd-form').addEventListener('submit', async e => { e.preventDefault(); const m = $('rd-msg'), ph = normPhone($('rd-phone').value), pin = $('rd-pin').value.trim(), lock = store.get('gf_rlock', { n: 0, until: 0 });
    if (lock.until > Date.now()) { m.textContent = 'Too many attempts. Wait a few minutes and try again.'; return; }
    const r0 = SHOP.riders.find(x => normPhone(x.phone) === ph); let okp = false; try { okp = await checkSecret(r0, pin); } catch {} const r = okp ? r0 : null; if (!r) { OPS.security.fails.unshift({ at: new Date().toISOString(), user: ph ? ph.slice(0, 4) + '***' + ph.slice(-3) : '', area: 'Rider sign-in' }); saveOps(); }
    if (!r) { lock.n++; if (lock.n >= 5) { lock.until = Date.now() + 5 * 60e3; lock.n = 0; } store.set('gf_rlock', lock); m.textContent = 'Sign-in failed. Check your details.'; return; }
    if (!r.active) { m.textContent = 'Your account is set to off duty. Ask the admin to switch you on.'; return; }
    store.set('gf_rlock', { n: 0, until: 0 }); riderSess.set(r.id); $('rd-pin').value = ''; m.textContent = ''; RENDER.rider(); });
}
const mapLink = o => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${o.address || ''}, ${o.zone}, Juja, Kenya`);
function toCollect(o) { if (o.payment_state === 'paid') return 0; if (o.pamoja) return o.pamoja.filter(s => !s.paid).reduce((a, s) => a + s.amount, 0); return o.total; }
/* ---------- rider data: shifts, fuel, goal ---------- */
if (!S().riderGoal) { S().riderGoal = 10; saveShop(); }
(function seedRider() { if (OPS.rd2) return; let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; OPS.shifts = []; OPS.fuel = []; const stations = ['Rubis Juja', 'Shell Juja Town', 'TotalEnergies Highpoint', 'Ola Gachororo'];
  for (const r of SHOP.riders) { let odo = 18400 + Math.floor(rnd() * 9000);
    for (let d = 14; d >= 1; d--) { const k = dayKey(Date.now() - d * 864e5), dn = OPS.orders.filter(o => o.rider === r.id && o.status === 'delivered' && dayKey(o.deliveredAt || o.created) === k); if (!dn.length) continue; const st = new Date(k + 'T0' + (6 + Math.floor(rnd() * 2)) + ':' + String(Math.floor(rnd() * 59)).padStart(2, '0')), en = new Date(k + 'T' + (17 + Math.floor(rnd() * 3)) + ':' + String(Math.floor(rnd() * 59)).padStart(2, '0'));
      const km = Math.round(dn.length * (4.5 + rnd() * 3)); odo += km; OPS.shifts.push({ id: 'SH-' + rid(4), rider: r.id, start: st.toISOString(), end: en.toISOString(), checks: 6, float: 500, deliveries: dn.length, km });
      if (d % 2 === 0) { const l = +(2.2 + rnd() * 1.6).toFixed(1); OPS.fuel.push({ id: 'FU-' + rid(4), rider: r.id, at: new Date(k + 'T07:30').toISOString(), litres: l, amount: Math.round(l * 178), odo, station: stations[Math.floor(rnd() * 4)] }); } } }
  OPS.empties = OPS.empties || {}; OPS.rd2 = true; saveOps(); })();
const myShift = id => (OPS.shifts || []).find(s => s.rider === id && !s.end);
const durHM = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
const sunOn = () => store.get('gf_sun', false);
const shopTel = () => 'tel:+' + S().wa;
function riderDone(id, from) { return OPS.orders.filter(o => o.rider === id && o.status === 'delivered' && (o.deliveredAt || o.created) >= from); }
const earnOf = l => l.length * S().riderFee + l.reduce((a, o) => a + (o.tip || 0), 0);
const ZORDER = () => Object.keys(SHOP.zones);
const routeSort = l => [...l].sort((a, b) => (b.emergency ? 1 : 0) - (a.emergency ? 1 : 0) || (b.status === 'out_for_delivery' ? 1 : 0) - (a.status === 'out_for_delivery' ? 1 : 0) || ZORDER().indexOf(a.zone) - ZORDER().indexOf(b.zone) || String(a.address).localeCompare(String(b.address)));

function drawRider(r) {
  const box = $('rd-app'); box.replaceChildren(); box.classList.toggle('sun', sunOn()); const td = today(), mine = OPS.orders.filter(o => o.rider === r.id), jobs = routeSort(mine.filter(o => ['confirmed', 'out_for_delivery'].includes(o.status) && !(o.forDate && o.forDate > td))), later = mine.filter(o => ['confirmed'].includes(o.status) && o.forDate && o.forDate > td), doneT = mine.filter(o => o.status === 'delivered' && dayKey(o.deliveredAt || o.created) === td);
  const free = OPS.orders.filter(o => !o.rider && ['pending', 'confirmed'].includes(o.status));
  /* header */
  const head = el('div', '', 'rd-head'), hl = el('div'); hl.append(el('span', 'GasFika rider · ' + r.plate, 'eyebrow'), el('h1', 'Habari, ' + r.name.split(' ')[0])); const acts = el('div', '', 'acts');
  acts.append(btn(sunOn() ? '☀ Normal view' : '☀ Sunlight mode', 'btn ghost sm', () => { store.set('gf_sun', !sunOn()); drawRider(r); }), btn('Help', 'btn ghost sm rd-sos', () => helpSheet(r)), btn('Sign out', 'btn ghost sm', () => { riderSess.end(); RENDER.rider(); })); head.append(hl, acts); box.append(head);
  /* shift */
  const sh = myShift(r.id); box.append(sh ? shiftBar(r, sh, doneT) : shiftStart(r));
  /* kpis + goal */
  const cash = riderCashOwed(r.id).amount, earn = earnOf(doneT);
  const k = el('div', '', 'rd-kpis'); [['To deliver', jobs.length, 1], ['Delivered today', doneT.length], ['Cash to hand in', money(cash)], ['Earned today', money(earn)]].forEach(([a, v, h]) => { const c = el('div', '', 'card kpi' + (h ? ' hl' : '')); c.append(el('span', a), el('strong', String(v))); k.append(c); }); box.append(k);
  const g = S().riderGoal, pct = Math.min(100, Math.round(doneT.length / g * 100)), goal = el('div', '', 'rd-goal'); const bar = el('div', '', 'bar'); const fill = el('i'); fill.style.width = '0%'; bar.append(fill); requestAnimationFrame(() => requestAnimationFrame(() => fill.style.width = pct + '%'));
  goal.append(el('div', '', 'line')); goal.firstChild.append(el('b', `Today's goal: ${doneT.length} of ${g} deliveries`), el('span', doneT.length >= g ? 'Goal reached. Hongera!' : `${g - doneT.length} to go`, 'small')); goal.append(bar); box.append(goal);
  /* tabs */
  const TB = [['jobs', `Jobs (${jobs.length})`], ['route', 'My route'], ['free', `Available (${free.length})`], ['done', `Done (${doneT.length})`], ['earn', 'Earnings'], ['fuel', 'Fuel']];
  const tabs = el('div', '', 'seg rd-tabs'); TB.forEach(([k2, t]) => { const b = btn(t, ''); b.setAttribute('aria-pressed', String(RTAB === k2)); b.onclick = () => { RTAB = k2; drawRider(r); }; tabs.append(b); }); box.append(tabs);
  const list = el('div', '', 'rd-list'); box.append(list);
  if (RTAB === 'route') routeView(list, r, jobs, later);
  else if (RTAB === 'earn') earnView(list, r);
  else if (RTAB === 'fuel') fuelView(list, r);
  else { const src = RTAB === 'jobs' ? jobs : RTAB === 'free' ? free : doneT;
    if (!src.length) list.append(el('div', RTAB === 'jobs' ? 'No jobs right now. Check Available for orders to pick up.' : RTAB === 'free' ? 'No orders waiting for a rider.' : 'Nothing delivered yet today.', 'card pad muted'));
    for (const o of src) list.append(jobCard(o, r));
    if (RTAB === 'jobs' && later.length) list.append(el('p', `${later.length} order${later.length === 1 ? '' : 's'} booked for tomorrow 5–7 am. See My route.`, 'small')); }
  /* cash */
  const ow = riderCashOwed(r.id), pend = OPS.cashIns.filter(c => c.rider === r.id && c.status === 'pending'), cb = el('div', '', 'card pad rd-cash'); cb.append(el('span', 'End of shift', 'eyebrow'), el('h3', 'Hand in cash'), line('Cash you collected (not yet handed in)', money(ow.amount)), el('p', `${ow.orders.length} cash order${ow.orders.length === 1 ? '' : 's'}: ${ow.orders.map(o => o.id).join(', ') || 'none'}`, 'small'));
  if (ow.amount) { const f = el('form', '', 'codebox'), a = inp('number', { min: 0, value: ow.amount, required: true }); f.append(lab('Amount you are handing in (KSh)', a), el('button', 'Hand in', 'btn')); f.onsubmit = e => { e.preventDefault(); const ci = riderDeclare(r, Number(a.value)); toast(`Handed in ${money(ci.declared)}. Accounts will count it.`); drawRider(r); }; cb.append(f); }
  for (const c of pend) cb.append(el('p', `${c.id}: ${money(c.declared)} handed in ${fmtDate(c.at)} · waiting for Accounts to count`, 'pill gold'));
  const last = OPS.cashIns.find(c => c.rider === r.id && c.status === 'confirmed'); if (last) cb.append(el('p', `Last confirmed: ${money(last.received)} of ${money(last.expected)}${last.note ? ' · ' + last.note : ''}`, 'small'));
  box.append(cb, el('p', `You earn ${money(S().riderFee)} per delivery plus all tips.`, 'small'));
  clearInterval(window._shTick); if (sh) window._shTick = setInterval(() => { const t = document.querySelector('#rd-app .sh-time'); if (!t || $('rider').hidden) return clearInterval(window._shTick); t.textContent = durHM(Date.now() - new Date(sh.start)); }, 30e3);
}

/* shift start with pre-ride checks */
const PRE = ['Helmet and reflector jacket on', 'Brakes and lights working', 'Tyres have enough air', 'Cylinder rack and straps secure', 'Phone charged, data bundles on', 'Leak-test spray and spanner packed'];
function shiftStart(r) { const c = el('form', '', 'card pad rd-shift'); c.append(el('span', 'Before you ride', 'eyebrow'), el('h3', 'Start your shift'), el('p', 'Tick each check. It keeps you and the customer safe.', 'small'));
  const cbs = PRE.map(t => { const l = el('label', '', 'check'), x = inp('checkbox'); l.append(x, el('span', t)); c.append(l); return x; }); const fl = inp('number', { min: 0, value: 500 }); c.append(lab('Change float you are carrying (KSh)', fl)); const m = el('p', '', 'msg');
  c.append(el('button', 'Start shift', 'btn wide'), m); c.onsubmit = e => { e.preventDefault(); if (cbs.some(x => !x.checked)) { m.textContent = 'Tick every check before you start.'; return; } OPS.shifts = OPS.shifts || []; OPS.shifts.push({ id: 'SH-' + rid(4), rider: r.id, start: new Date().toISOString(), end: null, checks: PRE.length, float: +fl.value || 0 }); r.active = true; saveShop(); audit(`${r.name} started shift`); saveOps(); toast('Shift started. Ride safe!'); drawRider(r); }; return c; }
function shiftBar(r, sh, doneT) { const c = el('div', '', 'rd-shiftbar'); const t = el('div'); t.append(el('span', 'On shift', 'dot-live'), el('b', durHM(Date.now() - new Date(sh.start)), 'sh-time'), el('span', ` since ${new Date(sh.start).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' })}`, 'small'));
  c.append(t, btn('End shift', 'btn ghost sm', () => { const d = riderDone(r.id, sh.start), cash = riderCashOwed(r.id).amount; sh.end = new Date().toISOString(); sh.deliveries = d.length; r.active = false; saveShop(); audit(`${r.name} ended shift`); saveOps();
    const s = el('div', '', 'card pad rd-summary'); s.append(el('span', 'Shift done', 'eyebrow'), el('h3', `${durHM(new Date(sh.end) - new Date(sh.start))} · ${d.length} deliveries`), line('Earned this shift', money(earnOf(d))), line('Tips', money(d.reduce((a, o) => a + (o.tip || 0), 0))), line('Cash to hand in', money(cash)), el('p', cash ? 'Hand in your cash below before you leave.' : 'No cash to hand in. Lala salama!', 'small')); drawRider(r); $('rd-app').insertBefore(s, $('rd-app').children[1]); })); return c; }

/* help / SOS */
function helpSheet(r) { const old = $('rd-help'); if (old) { old.remove(); return; } const c = el('div', '', 'card pad rd-help'); c.id = 'rd-help'; c.append(el('h3', 'Need help?'));
  const msg = el('p', '', 'small'); const loc = btn('Send my location to the shop', 'btn wa wide', () => { msg.textContent = 'Getting your location…'; if (!navigator.geolocation) { msg.textContent = 'Location is not available on this phone.'; return; }
    navigator.geolocation.getCurrentPosition(p => { const u = `https://www.google.com/maps?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; window.open(waTo(`${r.name} (${r.plate}) needs help. My location: ${u}`), '_blank', 'noopener'); msg.textContent = 'Location ready in WhatsApp. Press send.'; }, () => { msg.textContent = 'Could not get your location. Allow location, or call the shop.'; }, { enableHighAccuracy: true, timeout: 10000 }); });
  c.append(link('Call the shop', shopTel(), 'btn wide'), loc, el('div', '', 'acts'), msg); c.children[3].append(link('Police 999', 'tel:999', 'btn ghost sm'), link('Ambulance 1199', 'tel:1199', 'btn ghost sm'), link('Fire 999', 'tel:999', 'btn ghost sm'));
  c.append(el('p', 'Gas leak on the road: stop, switch off the engine, move the cylinder upright into open air, keep people and flames away, then call the shop.', 'small')); $('rd-app').insertBefore(c, $('rd-app').children[1]); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

/* route view */
function routeView(list, r, jobs, later) {
  const block = (title, l, note) => { const c = el('div', '', 'card pad rd-route'); c.append(el('span', note, 'eyebrow'), el('h3', title)); if (!l.length) { c.append(el('p', 'No stops.', 'small')); return c; }
    const dest = l[l.length - 1], wp = l.slice(0, -1).slice(0, 8).map(o => `${o.address}, ${o.zone}, Juja`).join('|');
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest.address + ', ' + dest.zone + ', Juja, Kenya')}${wp ? '&waypoints=' + encodeURIComponent(wp) : ''}&travelmode=driving`;
    const ol = el('ol', '', 'stops'); let zp = ''; l.forEach(o => { if (o.zone !== zp) { ol.append(el('li', o.zone, 'zone')); zp = o.zone; } const li = el('li', '', o.emergency ? 'urgent' : ''), t = el('div'); t.append(el('b', `${o.address} · ${(o.giftTo || o).name}`), el('span', `${o.item.replace(' · refill', '')}${o.qty > 1 ? ' × ' + o.qty : ''} · ${toCollect(o) ? 'collect ' + money(toCollect(o)) : 'paid'}${o.status === 'out_for_delivery' ? ' · on the bike' : ''}`, 'small')); li.append(t); ol.append(li); });
    const load = el('div', '', 'rd-load'); const cnt = {}; l.forEach(o => { const k = o.item.split(' · ')[0]; cnt[k] = (cnt[k] || 0) + (o.qty || 1); }); load.append(el('b', 'Load on the bike: '), document.createTextNode(Object.entries(cnt).map(([k, n]) => `${n} × ${k}`).join(', ')));
    c.append(load, ol, link('Open the whole route in Maps', url, 'btn wide', true)); return c; };
  if (jobs[0]) { const n = jobs[0], c = el('div', '', 'card pad rd-next'); c.append(el('span', 'Next stop', 'eyebrow'), el('h2', n.address || n.zone), el('p', `${n.zone} · ${(n.giftTo || n).name} · ${n.item.replace(' · refill', '')}`, 'muted'), el('div', '', 'acts')); c.lastChild.append(link('Navigate', mapLink(n), 'btn sm', true), link('Call', 'tel:' + (n.giftTo || n).phone, 'btn ghost sm')); list.append(c); }
  list.append(block('Today', jobs, `${jobs.length} stop${jobs.length === 1 ? '' : 's'} in order`)); if (later.length) list.append(block('Tomorrow, 5–7 am', routeSort(later), 'Booked ahead')); }

/* earnings view */
function earnView(list, r) { const now = new Date(), d0 = new Date(today() + 'T00:00'), w0 = new Date(d0.getTime() - ((now.getDay() + 6) % 7) * 864e5), m0 = new Date(now.getFullYear(), now.getMonth(), 1);
  const rows = [['Today', riderDone(r.id, d0.toISOString())], ['This week', riderDone(r.id, w0.toISOString())], ['This month', riderDone(r.id, m0.toISOString())]];
  const c = el('div', '', 'card pad'); c.append(el('span', 'Your money', 'eyebrow'), el('h3', 'Earnings'), table(['', 'Deliveries', 'Delivery pay', 'Tips', 'Total'], rows.map(([k, l]) => [k, String(l.length), money(l.length * S().riderFee), money(l.reduce((a, o) => a + (o.tip || 0), 0)), money(earnOf(l))]))); list.append(c);
  const lbl = [], val = []; for (let i = 6; i >= 0; i--) { const k = dayKey(Date.now() - i * 864e5); lbl.push(new Date(k + 'T12:00').toLocaleDateString('en-KE', { weekday: 'short' })); val.push(earnOf(OPS.orders.filter(o => o.rider === r.id && o.status === 'delivered' && dayKey(o.deliveredAt || o.created) === k))); } list.append(colChart('Last 7 days (KSh)', lbl, val, v => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(v), 6));
  const wk = SHOP.riders.map(x => ({ x, n: riderDone(x.id, w0.toISOString()).length })).sort((a, b) => b.n - a.n), pos = wk.findIndex(y => y.x.id === r.id) + 1;
  const rated = OPS.orders.filter(o => o.rider === r.id && o.rating), avg = rated.length ? (rated.reduce((a, o) => a + o.rating, 0) / rated.length).toFixed(1) : '—', tm = OPS.orders.filter(o => o.rider === r.id && o.deliveredAt && o.pickedAt).slice(0, 30).map(o => (new Date(o.deliveredAt) - new Date(o.pickedAt)) / 6e4), tm2 = OPS.orders.filter(o => o.rider === r.id && o.deliveredAt).slice(0, 40).map(o => (new Date(o.deliveredAt) - new Date(o.created)) / 6e4).filter(x => x > 0 && x < 240);
  const st = el('div', '', 'rd-kpis'); [['Rank this week', `#${pos} of ${wk.length}`], ['Average rating', avg + ' ★'], ['Ratings', rated.length], [tm.length ? 'Ride to door' : 'Order to door', (tm.length ? tm : tm2).length ? Math.round((tm.length ? tm : tm2).reduce((a, x) => a + x, 0) / (tm.length ? tm : tm2).length) + ' min' : '—']].forEach(([a, v]) => { const k = el('div', '', 'card kpi'); k.append(el('span', a), el('strong', String(v))); st.append(k); }); list.append(st);
  const sh = (OPS.shifts || []).filter(s => s.rider === r.id && s.end).slice(-7).reverse(); if (sh.length) { const c2 = el('div', '', 'card pad'); c2.append(el('h3', 'Recent shifts'), table(['Day', 'Hours', 'Deliveries', 'Km'], sh.map(s => [fmtDay(s.start), durHM(new Date(s.end) - new Date(s.start)), String(s.deliveries ?? '—'), s.km ? s.km + ' km' : '—']))); list.append(c2); } }

/* fuel view */
function fuelView(list, r) { const f = el('form', '', 'card pad'), l = inp('number', { min: 0.5, step: 0.1, placeholder: 'e.g. 2.5', required: true }), a = inp('number', { min: 50, step: 1, placeholder: 'e.g. 450', required: true }), odo = inp('number', { min: 0, placeholder: 'e.g. 21450' }), stn = el('select'); ['Rubis Juja', 'Shell Juja Town', 'TotalEnergies Highpoint', 'Ola Gachororo', 'Other'].forEach(x => stn.append(opt(x, x))); const m = el('p', '', 'msg');
  const g = el('div', '', 'fields'); g.append(lab('Litres', l), lab('Amount paid (KSh)', a), lab('Odometer reading (km)', odo), lab('Station', stn)); f.append(el('span', 'Fuel log', 'eyebrow'), el('h3', 'Record fuel'), el('p', 'Fuel you record is added to the shop expenses. Keep the receipt for Accounts.', 'small'), g, el('button', 'Save fuel', 'btn wide'), m);
  f.onsubmit = e => { e.preventDefault(); const L = +l.value, A = +a.value; if (!(L > 0) || !(A > 0)) { m.textContent = 'Enter litres and amount.'; return; } if (A / L < 120 || A / L > 260) { m.textContent = `That is ${money(Math.round(A / L))} a litre. Check the numbers.`; return; } OPS.fuel = OPS.fuel || []; const x = { id: 'FU-' + rid(4), rider: r.id, at: new Date().toISOString(), litres: L, amount: A, odo: +odo.value || null, station: stn.value }; OPS.fuel.push(x);
    OPS.expenses.unshift({ day: today(), category: 'Fuel', amount: A, note: `${r.name} · ${L} L at ${stn.value}${x.odo ? ' · odo ' + x.odo : ''}` }); audit(`${r.name} logged fuel ${money(A)}`); saveOps(); toast('Fuel saved'); drawRider(r); };
  list.append(f); const mine = (OPS.fuel || []).filter(x => x.rider === r.id).sort((a2, b) => b.at.localeCompare(a2.at)); const wk = mine.filter(x => Date.now() - new Date(x.at) < 7 * 864e5), wkSpend = wk.reduce((s, x) => s + x.amount, 0), wkDel = riderDone(r.id, new Date(Date.now() - 7 * 864e5).toISOString()).length;
  const withOdo = mine.filter(x => x.odo), kmL = withOdo.length > 1 ? ((withOdo[0].odo - withOdo[withOdo.length - 1].odo) / withOdo.slice(0, -1).reduce((s, x) => s + x.litres, 0)) : 0;
  const st = el('div', '', 'rd-kpis'); [['Fuel this week', money(wkSpend)], ['Per delivery', wkDel ? money(Math.round(wkSpend / wkDel)) : '—'], ['Km per litre', kmL > 0 ? kmL.toFixed(0) : '—'], ['Fills this week', wk.length]].forEach(([a2, v]) => { const k = el('div', '', 'card kpi'); k.append(el('span', a2), el('strong', String(v))); st.append(k); }); list.append(st);
  if (mine.length) { const c = el('div', '', 'card pad'); c.append(el('h3', 'Your fuel history'), table(['Date', 'Station', 'Litres', 'Amount', 'Odometer'], mine.slice(0, 10).map(x => [fmtDay(x.at), x.station, x.litres + ' L', money(x.amount), x.odo ? x.odo.toLocaleString('en-KE') : '—']))); list.append(c); } }

/* job card */
const PROBLEMS = ['Customer not answering', 'Cannot find the place', 'Customer cancelled at the door', 'Wrong cylinder brand or size', 'Leak or bad seal found', 'Customer has no money', 'Bike breakdown'];
function jobCard(o, r) {
  const c = el('article', '', 'card rd-job' + (o.emergency ? ' urgent' : '')), h = el('div', '', 'line'); h.style.margin = '0'; const t = el('div');
  t.append(el('span', o.id + (o.emergency ? ' · GAS IMEISHA NOW' : '') + (o.forDate && o.forDate > today() ? ' · TOMORROW 5–7 AM' : ''), 'eyebrow'), el('h3', `${o.item}${o.qty ? ' × ' + o.qty : ''}`)); h.append(t, el('span', STN[o.status], 'chip ' + o.status)); c.append(h);
  const extras = [o.gift && '🎁 Give: ' + o.gift, ...Object.entries(o.addons || {}).map(([id, n]) => '+ ' + (SHOP.accessories.find(a => a.id === id)?.name || id) + ' × ' + n), o.safety && '🔧 Do a safety check', o.swapFrom && '↔ Collect a ' + o.swapFrom + ' empty', o.tradeIn && '♻ Collect old burner or regulator', o.giftTo && '🎁 Gift for ' + o.giftTo.name, o.gatePhoto && '📷 Customer sent a gate photo on WhatsApp'].filter(Boolean);
  const info = el('div', '', 'rd-info'); const cust = el('div'), rawPh = o.giftTo ? o.giftTo.phone : o.phone; cust.append(el('b', o.giftTo ? o.giftTo.name : o.name), el('span', o.status === 'delivered' ? rawPh.slice(0, 4) + ' *** ' + rawPh.slice(-3) : showPhone(rawPh))); const addr = el('div'); addr.append(el('b', o.zone), el('span', o.address || '')); info.append(cust, addr); c.append(info);
  if (o.note) c.append(el('p', '“' + o.note + '”', 'small'));
  if (extras.length) { const ul = el('ul', '', 'rd-extras'); extras.forEach(x => ul.append(el('li', x))); c.append(ul); }
  const due = toCollect(o); c.append(line(due ? 'Collect' : 'Payment', due ? `${money(due)} · ${({ mpesa: 'M-Pesa Till ' + S().till, cash: 'Cash', pamoja: 'Lipa Pamoja balance' })[o.pay] || o.pay}` : 'Already paid'));
  if (o.status === 'delivered') { c.append(el('p', `Delivered ${o.deliveredAt ? fmtDate(o.deliveredAt) : ''}${o.tip ? ' · tip ' + money(o.tip) : ''}${o.emptyIn ? ' · empty collected: ' + o.emptyIn : ''}`, 'small')); if (o.tipNote) c.append(el('p', '“' + o.tipNote + '”', 'rd-note')); return c; }
  const ph = o.giftTo ? o.giftTo.phone : o.phone, fn = (o.giftTo || o).name.split(' ')[0], wa = t2 => 'https://wa.me/254' + ph.slice(1) + '?text=' + encodeURIComponent(t2);
  const acts = el('div', '', 'acts'); acts.append(link('Call', 'tel:' + ph, 'btn ghost sm'), link('WhatsApp', wa(`Hello ${fn}, this is ${r.name.split(' ')[0]}, your GasFika rider. I'm on my way with your gas.`), 'btn wa sm', true), link('Map', mapLink(o), 'btn ghost sm', true)); c.append(acts);
  const msg = el('p', '', 'msg');
  if (!o.rider) { c.append(btn('Take this job', 'btn wide', () => { if (!myShift(r.id)) { msg.textContent = 'Start your shift first (top of the page).'; return; } o.rider = r.id; if (o.status === 'pending') o.status = 'confirmed'; audit(`${r.name} took ${o.id}`); saveOps(); RTAB = 'jobs'; drawRider(r); }), msg); return c; }
  if (o.status === 'out_for_delivery') { const q = el('div', '', 'rd-quick'); q.append(el('span', 'Quick message', 'small')); [['5 min away', `Hi ${fn}, I'm about 5 minutes away with your gas. – ${r.name.split(' ')[0]}, GasFika`], ['At the gate', `Hi ${fn}, I'm at the gate with your gas. Please come out or tell me the house. – GasFika`], ["Can't find you", `Hi ${fn}, I'm near ${o.address || o.zone} but can't find you. Please share your location or call me. – GasFika`]].forEach(([l2, t2]) => q.append(link(l2, wa(t2), 'chip-btn', true))); c.append(q); }
  if (o.status === 'confirmed') { const ck = el('label', '', 'check'), cb = inp('checkbox'); ck.append(cb, el('span', 'Checked: right brand and size, seal intact, no leak, cylinder upright on the bike.')); c.append(ck, btn('Picked up · on my way', 'btn wide', () => { if (!myShift(r.id)) { msg.textContent = 'Start your shift first (top of the page).'; return; } if (!cb.checked) { msg.textContent = 'Tick the safety checks first.'; return; } o.status = 'out_for_delivery'; o.pickedAt = new Date().toISOString(); audit(`${r.name} picked up ${o.id}`); saveOps(); drawRider(r); }), msg); }
  if (o.status === 'out_for_delivery') { const f = el('form', '', 'rd-done'), pin = inp('text', { inputMode: 'numeric', maxLength: 4, placeholder: '4 digits', required: true }), g = el('div', '', 'fields');     const emp = el('select'); emp.append(opt('', 'No empty collected'), ...brands().flatMap(b => ['6 kg', '13 kg'].map(sz => opt(`${b} ${sz}`, `${b} ${sz}`)))); const p0 = P(o.sku); if (p0 && p0.kind === 'refill') emp.value = o.swapFrom ? `${o.swapFrom} ${p0.size}` : `${p0.brand} ${p0.size}`; g.append(lab('Empty cylinder collected', emp));
    let code = null, cashCb = null; if (due) { if (o.pay === 'cash') { const l = el('label', '', 'check'); cashCb = inp('checkbox'); l.append(cashCb, el('span', `I received ${money(due)} cash`)); g.append(l); } else { code = inp('text', { maxLength: 10, placeholder: 'e.g. SLK4H7XQ2P' }); code.style.textTransform = 'uppercase'; g.append(lab('M-Pesa code from the customer', code)); } }
    g.append(lab('Delivery code (the customer reads it out after paying)', pin)); f.append(el('strong', due ? 'Confirm payment, then the delivery code' : 'Confirm the delivery code'), g, el('button', 'Mark delivered', 'btn wide'), msg); f.onsubmit = e => { e.preventDefault(); msg.textContent = '';
      if (o.pin && pin.value.trim() !== o.pin) { msg.textContent = 'That code is wrong. Ask the customer to read it from their order.'; return; }
      if (due) { if (cashCb && !cashCb.checked) { msg.textContent = 'Confirm you received the cash.'; return; } if (code) { const cd = code.value.trim().toUpperCase(); if (!/^[A-Z0-9]{10}$/.test(cd)) { msg.textContent = 'Enter the 10-character M-Pesa code.'; return; } if (OPS.orders.some(x => x !== o && x.ref === cd)) { msg.textContent = 'That M-Pesa code was already used.'; return; } o.ref = cd; if (o.pamoja) o.pamoja.forEach(s => { s.paid = true; }); } else o.ref = 'CASH'; o.payment_state = 'paid'; o.paid_at = new Date().toISOString(); }
      o.status = 'delivered'; o.deliveredAt = new Date().toISOString(); if (emp.value) { o.emptyIn = emp.value; OPS.empties = OPS.empties || {}; OPS.empties[emp.value] = (OPS.empties[emp.value] || 0) + 1; }
      audit(`${r.name} delivered ${o.id}`); saveOps(); toast('Delivered. Asante!'); drawRider(r); };
    c.append(f); }
  /* problem report */
  const pb = el('details', '', 'rd-problem'); pb.append(el('summary', 'Problem with this delivery')); const sel = el('select'); PROBLEMS.forEach(p => sel.append(opt(p, p))); const nt = inp('text', { maxLength: 120, placeholder: 'Anything to add (optional)' }), pm = el('p', '', 'msg');
  pb.append(lab('What happened?', sel), nt, btn('Report to the shop', 'btn dark sm', () => { const t2 = { id: 'TKT-' + rid(4), created: new Date().toISOString(), type: 'Rider report', order: o.id, details: `${r.name}: ${sel.value}${nt.value.trim() ? ' – ' + nt.value.trim() : ''} (${o.id}, ${o.address}, ${o.zone})`, phone: o.phone, name: o.name, pref: 'Phone call', status: 'Open', priority: /Leak|breakdown/.test(sel.value) ? 'High' : 'Normal' }; OPS.tickets = OPS.tickets || []; OPS.tickets.unshift(t2); o.problem = sel.value; audit(`${r.name} reported: ${sel.value} on ${o.id}`); saveOps(); pm.className = 'msg ok'; pm.textContent = 'Reported. The shop will call you.'; }), link('Call the shop', shopTel(), 'btn ghost sm'), pm);
  c.append(pb);
  return c;
}
