'use strict';
/* ================= gas tracker ================= */
const KG_DAY = { 1: 0.12, 2: 0.17, 3: 0.24, 5: 0.33 };
const getLog = () => store.get('gf_gaslog', []);
const getUse = () => store.get('gf_usage', { people: getAcct()?.people || 3, use: 1 });
const COACH = [['lid', 'Cook with a lid on the pot', .10], ['pressure', 'Use a pressure cooker for beans, githeri and meat', .20], ['soak', 'Soak beans and maize overnight', .08], ['flame', 'Keep the flame under the pot, not up the sides', .05], ['flask', 'Boil water once and keep tea in a flask', .05], ['batch', 'Cook bigger batches and reheat', .05]];
const coachFactor = () => { const on = store.get('gf_coach', []); return COACH.filter(c => on.includes(c[0])).reduce((f, c) => f * (1 - c[2]), 1); };
const modelDays = (size, u, f = coachFactor()) => Math.round(parseFloat(size) / (KG_DAY[u.people] * u.use * f));
function learned(log) { const s = [...log].sort((a, b) => a.date.localeCompare(b.date)), r = []; for (let i = 0; i < s.length - 1; i++) { const d = daysBetween(s[i].date, s[i + 1].date); if (d >= 3 && d <= 200) r.push({ kg: parseFloat(s[i].size), d, from: s[i] }); } return r; }
function estimate(entry, log, u) { const model = modelDays(entry.size, u), h = learned(log); if (!h.length) return { days: model, model, real: null };
  const kgDay = h.reduce((a, x) => a + x.kg, 0) / h.reduce((a, x) => a + x.d, 0), real = Math.round(parseFloat(entry.size) / kgDay), w = Math.min(.75, h.length * .25); return { days: Math.round(model * (1 - w) + real * w), model, real }; }
function addLog(e) { const l = getLog(); l.push({ id: rid(6), ...e }); l.sort((a, b) => b.date.localeCompare(a.date)); store.set('gf_gaslog', l.slice(0, 150)); }
function gasStatus() { const log = getLog(), cur = log[0]; if (!cur) return null; const e = estimate(cur, log, getUse()), used = Math.max(0, daysBetween(cur.date, today())); let left = e.days - used;
  const w = store.get('gf_weigh', null); if (w && w.date >= cur.date) { const kgDay = parseFloat(cur.size) / e.days; left = Math.round(w.kg / kgDay) - daysBetween(w.date, today()); e.days = used + Math.max(left, 0) || e.days; }
  const  end = D(today()); end.setDate(end.getDate() + Math.max(0, left)); return { cur, e, used, left, end, pct: Math.max(0, Math.min(100, Math.round(left / e.days * 100))) }; }
function reorder(brand, size) { const p = SHOP.products.find(x => x.brand === brand && x.size === size && x.kind === 'refill'); if (!p) { location.hash = 'order'; return; } CART.kind = 'refill'; CART.brand = brand; CART.size = size; CART.sku = p.sku; saveCart(); location.hash = 'order'; }

RENDER['my-gas'] = () => {
  const log = getLog(), u = getUse(), g = gasStatus(); $('mg-people').value = String(u.people); $('mg-use').value = String(u.use); if (!$('mg-date').value) $('mg-date').value = today();
  /* alert / reminder */
  const al = $('mg-alert'); al.replaceChildren();
  if (g && g.left <= 3) { const a = el('div', '', 'alert'); const t = el('div'); t.append(el('b', g.left > 0 ? `Gas running low: about ${g.left} day${g.left === 1 ? '' : 's'} left` : 'Your gas is probably finished'), el('div', 'Reorder now so you are not caught mid-cooking.', 'small')); t.lastChild.style.color = '#cfc7ba';
    const acts = el('div', '', 'acts'); acts.append(btn('Reorder ' + g.cur.brand + ' ' + g.cur.size, 'btn', () => reorder(g.cur.brand, g.cur.size)), link('Remind me on WhatsApp', waLink(`Hello GasFika, please remind me to refill my ${g.cur.brand} ${g.cur.size}. It should run out around ${fmtDay(g.end)}.`), 'btn ghost', true)); al.append(a); a.append(t, acts); }
  /* now */
  const now = $('mg-now'); now.replaceChildren(); const box = el('div', '', 'card mg-now live');
  if (!g) { const ph = el('div', '', 'ph'); ph.append(gasTank(0, '#c9c2b5', 'No cylinder')); const t = el('div'); t.append(el('h2', 'No cylinders logged yet'), el('p', 'Add the cylinder you are using now: the date you connected it, the brand and the size. Orders you place on GasFika are added for you.', 'muted')); box.append(ph, t); }
  else { const kg = parseFloat(g.cur.size), kgDay = kg / g.e.days, leftKg = Math.max(0, kg * g.pct / 100), endAt = new Date(D(g.cur.date).getTime() + g.e.days * 864e5), ph = el('div', '', 'ph'); ph.append(gasTank(g.pct / 100, BRAND_COLOR[g.cur.brand] || '#555', `${g.pct}%`));
    const t = el('div'); t.append(el('span', `Using now · ${g.cur.brand} ${g.cur.size} · connected ${fmtDay(g.cur.date + 'T12:00')}`, 'eyebrow'));
    const cd = el('div', '', 'countdown'); t.append(cd); const tick = () => { const ms = Math.max(0, endAt - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); cd.replaceChildren(...(ms ? [[d, 'days'], [h, 'hrs'], [m, 'min']].map(([v, u]) => { const c = el('div'); c.append(el('b', String(v).padStart(2, '0')), el('span', u)); return c; }) : [el('b', 'Probably empty', 'empty')])); }; tick(); clearInterval(window._gasTick); window._gasTick = setInterval(() => { if (!$('my-gas').hidden) tick(); }, 30e3);
    const tod = endAt.getHours(), part = tod < 12 ? 'morning' : tod < 17 ? 'afternoon' : 'evening';
    t.append(el('p', g.left > 0 ? `Runs out around ${fmtDay(endAt)}, ${part}` : `${g.used} days in, ${g.used - g.e.days} more than expected.`, 'runs'));
    const facts = el('div', '', 'gas-facts'); [[`${leftKg.toFixed(1)} kg`, 'gas left'], [`${(kgDay).toFixed(2)} kg`, 'used per day'], [g.cur.price ? money(g.cur.price / g.e.days) : money(kgDay * ((P(SHOP.products.find(x => x.brand === g.cur.brand && x.size === g.cur.size)?.sku)?.price || 1350) / kg)), 'cooking cost per day']].forEach(([v, k]) => { const f = el('div'); f.append(el('b', v), el('span', k)); facts.append(f); }); t.append(facts);
    t.append(el('p', g.e.real ? `Estimate ${g.e.days} days per cylinder: normal use for your home is ${g.e.model} days and your last cylinders lasted about ${g.e.real}.` : `Estimate ${g.e.days} days for normal use. Log your next cylinder and the estimate learns from you.`, 'small'));
    const acts = el('div', '', 'acts'); const p = SHOP.products.find(x => x.brand === g.cur.brand && x.size === g.cur.size && x.kind === 'refill');
    if (p) acts.append(btn((g.left <= 3 ? 'Reorder now · ' : 'Order refill · ') + money(p.price), 'btn' + (g.left <= 3 ? ' pulse' : ''), () => reorder(p.brand, p.size)));
    acts.append(btn('It ran out today', 'btn ghost', () => { $('mg-date').value = today(); $('mg-brand').value = g.cur.brand; $('mg-size').value = g.cur.size; $('mg-msg').className = 'msg ok'; $('mg-msg').textContent = 'Log the new cylinder you connected today.'; $('mgform').scrollIntoView({ behavior: 'smooth', block: 'center' }); }), btn('Weigh it', 'btn ghost', () => $('wform').scrollIntoView({ behavior: 'smooth', block: 'center' })));
    t.append(acts); box.append(ph, t); }
  now.append(box);
  const hist = learned(log).slice(-8); if (hist.length > 1) { const lbls = hist.map(h => new Date(h.from.date + 'T12:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })); const ch = colChart('How long your last cylinders lasted (days)', lbls, hist.map(h => h.d), v => v + 'd', hist.length - 1); ch.classList.add('mg-hist'); now.append(ch); }
  /* kpis */
  const yr = String(new Date().getFullYear()), ty = log.filter(x => x.date.startsWith(yr)), h = learned(log), spent = ty.reduce((a, x) => a + (x.price || 0), 0);
  const avg = h.length ? Math.round(h.reduce((a, x) => a + x.d, 0) / h.length) : null, perDay = h.length ? h.reduce((a, x) => a + (x.from.price || 0), 0) / h.reduce((a, x) => a + x.d, 0) : (g && g.cur.price ? g.cur.price / g.e.days : 0);
  const k = $('mg-kpis'); k.replaceChildren(); [['Cylinders this year', ty.length], ['Spent on gas this year', money(spent)], ['A cylinder lasts you', avg ? avg + ' days' : '—', 1], ['Cooking gas per day', perDay ? money(perDay) : '—']].forEach(([a, b, hl]) => { const c = el('div', '', 'card kpi' + (hl ? ' hl' : '')); c.append(el('span', a), el('strong', String(b))); k.append(c); });
  /* guide */
  const gd = $('mg-guide'); gd.replaceChildren(); const mx = modelDays('13 kg', { people: 1, use: .75 });
  for (const sz of ['6 kg', '13 kg']) { const d = modelDays(sz, u), r = el('div'), b = el('i'); b.style.width = Math.max(4, d / mx * 100) + '%'; const mid = el('span'); mid.append(b); r.append(el('span', sz + ' cylinder'), mid, el('strong', d + ' days')); gd.append(r); }
  renderSub(g, u); renderCoach();
  /* table */
  const tb = $('mg-table'); tb.replaceChildren(); const hr = el('tr'); ['Connected', 'Cylinder', 'Price', 'From', 'Lasted', ''].forEach(x => hr.append(el('th', x))); const th = el('thead'); th.append(hr); const body = el('tbody'); const asc = [...log].sort((a, b) => a.date.localeCompare(b.date));
  for (const x of log) { const i = asc.findIndex(y => y.id === x.id), nx = asc[i + 1], r = el('tr'), td = el('td');
    td.append(btn('Remove', 'btn ghost sm', () => { store.set('gf_gaslog', getLog().filter(y => y.id !== x.id)); RENDER['my-gas'](); }));
    r.append(el('td', fmtDay(x.date + 'T12:00')), el('td', x.brand + ' ' + x.size), el('td', x.price ? money(x.price) : '—'), el('td', x.from), el('td', nx ? daysBetween(x.date, nx.date) + ' days' : 'In use'), td); body.append(r); }
  if (!log.length) { const r = el('tr'), c = el('td', 'Nothing logged yet.'); c.colSpan = 6; r.append(c); body.append(r); }
  tb.append(th, body);
};
/* animated gas tank */
function gasTank(level, color, labelTxt) { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 160 230'); sv.classList.add('tank'); const id = 't' + rid(4);
  sv.innerHTML = `<defs><clipPath id="${id}c"><rect x="22" y="48" width="116" height="160" rx="30"/></clipPath><linearGradient id="${id}g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#ff5a1f"/></linearGradient><linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>
  <path d="M52 52V26q0-10 10-10h36q10 0 10 10v26" fill="none" stroke="${color}" stroke-width="9" stroke-linejoin="round"/><rect x="72" y="8" width="16" height="12" rx="3" fill="#a9a59c"/>
  <rect x="22" y="48" width="116" height="160" rx="30" fill="#f4f1ea"/>
  <g clip-path="url(#${id}c)"><g class="liquid" style="transform:translateY(${(1 - level) * 160}px)"><path class="wave" d="M0 52 Q20 44 40 52 T80 52 T120 52 T160 52 T200 52 T240 52 T280 52 V260 H0Z" fill="url(#${id}g)"/><path class="wave w2" d="M0 56 Q20 49 40 56 T80 56 T120 56 T160 56 T200 56 T240 56 T280 56 V260 H0Z" fill="#ff6a2b" opacity=".45"/></g></g>
  <rect x="22" y="48" width="116" height="160" rx="30" fill="url(#${id}s)" stroke="${color}" stroke-width="5"/>
  <rect x="34" y="212" width="92" height="12" rx="4" fill="${color}"/>`;
  const tx = document.createElementNS(NS, 'text'); tx.setAttribute('x', 80); tx.setAttribute('y', 136); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('class', 'tank-l'); tx.textContent = labelTxt; sv.append(tx);
  const liq = sv.querySelector('.liquid'); if (!REDUCED) { liq.style.transition = 'none'; liq.style.transform = 'translateY(0px)'; requestAnimationFrame(() => requestAnimationFrame(() => { liq.style.transition = 'transform 1.8s cubic-bezier(.3,.7,.2,1)'; liq.style.transform = `translateY(${(1 - level) * 160}px)`; })); }
  return sv; }
/* subscription */
function renderSub(g, u) { const box = $('sub-box'); box.replaceChildren(); const sub = store.get('gf_sub', null);
  box.append(el('span', T('Gas subscription', 'Usajili wa gesi'), 'eyebrow'));
  if (sub) { box.append(el('h3', `${sub.brand} ${sub.size} every ${sub.weeks} weeks`), line('Next delivery', fmtDay(sub.next + 'T12:00')), line('Price', money(sub.price) + ` (−${S().subDiscount}%)`), line('Status', sub.paused ? 'Paused' : 'Active'));
    const a = el('div', '', 'acts'); a.style.marginTop = '12px';
    a.append(btn(sub.paused ? 'Resume' : 'Pause', 'btn ghost sm', () => { sub.paused = !sub.paused; store.set('gf_sub', sub); RENDER['my-gas'](); }), btn('Skip next', 'btn ghost sm', () => { const d = D(sub.next); d.setDate(d.getDate() + sub.weeks * 7); sub.next = dayKey(d); store.set('gf_sub', sub); RENDER['my-gas'](); }), btn('Cancel', 'btn ghost sm', () => { store.set('gf_sub', null); RENDER['my-gas'](); }));
    box.append(a, link('Send changes to GasFika', waLink(`Hello GasFika, my gas subscription: ${sub.brand} ${sub.size} every ${sub.weeks} weeks, next ${fmtDay(sub.next + 'T12:00')}${sub.paused ? ' (PAUSED)' : ''}.`), 'btn wa sm', true)); box.lastChild.style.marginTop = '10px'; return; }
  const brand = g?.cur.brand || getAcct()?.brand || 'K-Gas', size = g?.cur.size || getAcct()?.size || '6 kg', p = SHOP.products.find(x => x.brand === brand && x.size === size && x.kind === 'refill');
  const days = g ? g.e.days : modelDays(size, u), weeks = Math.max(1, Math.round(days / 7));
  box.append(el('h3', 'Never run out again'), el('p', `We deliver your ${brand} ${size} automatically every ${weeks} weeks, based on how long your gas lasts, with ${S().subDiscount}% off. Pause or skip any time.`, 'muted'));
  if (!p) return; const price = Math.round(p.price * (1 - S().subDiscount / 100));
  box.append(line('Each delivery', money(price) + ' + delivery'), btn('Start subscription', 'btn dark', () => { const a = getAcct(); if (!a) { toast('Create an account first'); location.hash = 'signup'; return; }
    const next = g ? dayKey(g.end - 2 * 864e5) : dayKey(Date.now() + days * 864e5); const s = { brand, size, weeks, price, next: next < today() ? today() : next, paused: false, created: today() }; store.set('gf_sub', s); opsAddSub(s, a); RENDER['my-gas'](); }));
}
function initMyGas() {
  const b = $('mg-brand'); b.replaceChildren(...brands().map(x => opt(x, x)), opt('Other', 'Other brand'));
  $('mgform').addEventListener('submit', e => { e.preventDefault(); const d = $('mg-date').value, m = $('mg-msg'); if (!d || d > today()) { m.className = 'msg'; m.textContent = 'Choose today or an earlier date.'; return; }
    addLog({ date: d, brand: b.value, size: $('mg-size').value, price: Number($('mg-price').value) || 0, from: $('mg-from').value }); $('mg-price').value = ''; m.textContent = ''; RENDER['my-gas'](); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  ['mg-people', 'mg-use'].forEach(i => $(i).addEventListener('change', () => { store.set('gf_usage', { people: Number($('mg-people').value), use: Number($('mg-use').value) }); RENDER['my-gas'](); }));
}

/* ================= account ================= */
function prefill() { const a = getAcct(); if (!a) return; const f = $('oform');
  for (const [k, v] of [['phone', showPhone(a.phone)], ['name', a.name], ['estate', a.estate], ['house', a.house], ['landmark', a.landmark]]) if (!f[k].value) f[k].value = v;
  if (SHOP.zones[a.zone] != null) { $('zone').value = a.zone; $('pp-zone').value = a.zone; }
  if (!$('pp-phone').value) $('pp-phone').value = showPhone(a.phone); if (!$('pp-name').value) $('pp-name').value = a.name; if (!$('pp-estate').value) $('pp-estate').value = a.estate; }
RENDER.signup = () => { const a = getAcct(); $('nav-acct').textContent = a ? T('Account', 'Akaunti') : T('Sign up', 'Jisajili'); $('su-wrap').hidden = !!a; const box = $('acct'); box.hidden = !a; box.replaceChildren(); if (!$('su-last').value) $('su-last').value = dayKey(Date.now() - 10 * 864e5); if (!a) return;
  const c = el('div', '', 'card pad'); const top = el('div', '', 'line'); top.style.alignItems = 'start'; const t = el('div'); t.append(el('span', 'My account', 'eyebrow'), el('h2', 'Habari, ' + a.name.split(' ')[0])); top.append(t, btn('Sign out on this phone', 'btn ghost sm', () => { store.set('gf_account', null); RENDER.signup(); })); c.append(top);
  const g = gasStatus(); if (g) { const rb = el('div', '', 'runout'); rb.append(el('span', g.left > 0 ? `Your ${g.cur.brand} ${g.cur.size} should last until about` : 'Your gas is probably running low', 'small'), el('strong', g.left > 0 ? `${fmtDay(g.end)} · ${g.left} days left` : 'Time for a refill'));
    const ga = el('div', '', 'gauge'), sp = el('span'); sp.style.width = g.pct + '%'; ga.append(sp); rb.append(ga, link('Open my gas tracker →', '#my-gas', '')); rb.lastChild.style.fontWeight = '700'; c.append(rb); }
  const acts = el('div', '', 'acts'); const usual = SHOP.products.find(p => p.brand === a.brand && p.size === a.size && p.kind === 'refill');
  if (usual) acts.append(btn(`Reorder ${a.brand} ${a.size} · ${money(usual.price + (SHOP.zones[a.zone] || 0))}`, 'btn', () => reorder(a.brand, a.size)));
  acts.append(btn('I refilled today', 'btn ghost', () => { addLog({ date: today(), brand: a.brand, size: a.size, price: 0, from: 'GasFika' }); RENDER.signup(); toast('Logged. Your tracker restarted.'); }));
  if (a.wa) acts.append(link('Turn on WhatsApp reminders', waLink(`Hello GasFika, please add me to refill reminders.\nName: ${a.name}\nPhone: ${showPhone(a.phone)}\nCylinder: ${a.brand} ${a.size}\nArea: ${a.zone}, ${a.estate}`), 'btn dark', true));
  c.append(acts);
  const n = stampCount() % S().loyaltyEvery, d = el('div'); d.style.marginTop = '20px';
  d.append(line('Phone', showPhone(a.phone)), line('Deliver to', [a.estate, a.house, a.landmark].filter(Boolean).join(', ') + ' · ' + a.zone), line('Cylinder', a.brand + ' ' + a.size), line('Moto Rewards', 'Counted on ' + showPhone(a.phone)), line('Your referral code', refCodeOf(a)), line('Orders from this device', String(myOrders().length)), line('Pole Pole plans', String(myPlans().length)));
  c.append(d, btn('Edit my details', 'btn ghost sm', () => { for (const [k, v] of [['su-name', a.name], ['su-phone', showPhone(a.phone)], ['su-zone', a.zone], ['su-estate', a.estate], ['su-house', a.house], ['su-landmark', a.landmark], ['su-brand', a.brand], ['su-size', a.size], ['su-people', String(a.people)]]) $(k).value = v; $('su-wa').checked = a.wa; $('su-terms').checked = true; $('su-wrap').hidden = false; box.hidden = true; }));
  box.append(c); };
function initAccount() {
  zoneOpts($('su-zone')); $('su-brand').replaceChildren(...brands().map(x => opt(x, x)), opt('Other', 'Other brand'));
  $('suform').addEventListener('submit', e => { e.preventDefault(); const m = $('su-msg'), ph = normPhone($('su-phone').value);
    if ($('su-name').value.trim().length < 2) { m.textContent = 'Enter your name.'; return; } if (!ph) { m.textContent = 'Enter a valid mobile number, e.g. 0712 345 678.'; return; }
    if (!$('su-estate').value.trim()) { m.textContent = 'Tell us your estate or building.'; return; } if (!$('su-terms').checked) { m.textContent = 'Please agree so we can keep your details.'; return; }
    const a = { name: $('su-name').value.trim(), phone: ph, zone: $('su-zone').value, estate: $('su-estate').value.trim(), house: $('su-house').value.trim(), landmark: $('su-landmark').value.trim(), brand: $('su-brand').value, size: $('su-size').value, people: Number($('su-people').value), wa: $('su-wa').checked, ref: $('su-ref').value.trim().toUpperCase(), created: new Date().toISOString() };
    store.set('gf_account', a); store.set('gf_usage', { people: a.people, use: getUse().use || 1 });
    const last = $('su-last').value; if (!getLog().length && last && a.brand !== 'Other') addLog({ date: last, brand: a.brand, size: a.size, price: 0, from: 'GasFika' });
    if (a.ref) { APPLIED_CODE = a.ref; $('code').value = a.ref; }
    opsAddCustomer(a); m.textContent = ''; prefill(); RENDER.signup(); window.scrollTo(0, 0); toast('Account created'); });
}

/* ================= Lipa Pole Pole ================= */
const myPlans = () => store.get('gf_plans', []);
function ppProducts() { const s = $('pp-product'), v = s.value; s.replaceChildren(...SHOP.products.filter(p => p.kind !== 'business').map(p => opt(p.sku, `${p.brand} ${p.size} · ${kindName(p.kind).toLowerCase()} · ${money(p.price)}`))); s.value = v && P(v) ? v : 'total-new-6'; }
function planCalc() { const p = P($('pp-product').value), fee = SHOP.zones[$('pp-zone').value] || 0, amt = Math.max(0, Number($('pp-amount').value) || 0), freq = $('pp-freq').value, target = p.price + fee, n = amt > 0 ? Math.ceil(target / amt) : 0, end = new Date(); end.setDate(end.getDate() + (freq === 'daily' ? n : n * 7)); return { p, fee, amt, freq, target, n, end }; }
function renderPlanCalc() { const c = planCalc(), o = $('pp-out'); o.replaceChildren();
  const ph = el('div'); ph.style.cssText = 'height:170px;display:flex;justify-content:center'; ph.append(cylImg(c.p.brand, c.p.size)); ph.firstChild.style.cssText = 'height:100%;width:auto;max-width:100%;object-fit:contain'; o.append(ph);
  o.append(el('span', 'Your plan', 'eyebrow'), el('h3', label(c.p)), line('Cylinder', money(c.p.price)), line('Delivery · ' + $('pp-zone').value, money(c.fee)), line('Plan total', money(c.target), 'total'));
  if (c.amt < 50) { o.append(el('p', 'The smallest payment is KSh 50.', 'msg')); return; }
  o.append(el('div', money(c.amt) + (c.freq === 'daily' ? ' a day' : ' a week'), 'big'), el('p', `${c.n} payments · fully paid around ${fmtDay(c.end)}`, 'muted'));
  const bar = el('div', '', 'bars'); for (let i = 0; i < Math.min(c.n, 40); i++) bar.append(el('span')); o.append(bar, el('p', `Pay to Till ${S().till} at your own pace. Pay more on good days and finish sooner.`, 'small'));
  $('pp-quick').replaceChildren(...(c.freq === 'daily' ? [50, 100, 150, 200] : [300, 500, 700, 1000]).map(v => { const b = btn(money(v), ''); b.setAttribute('aria-pressed', String(v === c.amt)); b.onclick = () => { $('pp-amount').value = v; renderPlanCalc(); }; return b; })); }
const planText = p => ["Hello GasFika, I'm starting a Lipa Pole Pole plan.", 'Plan: ' + p.id, 'Saving for: ' + p.item, 'Plan total: ' + money(p.target), `I'll pay ${money(p.amt)} ${p.freq} to Till ${S().till}`, 'Name: ' + p.name, 'Phone: ' + showPhone(p.phone), 'Address: ' + p.estate + ', ' + p.zone].join('\n');
function renderMyPlans(newId) { const l = myPlans(); $('my-plans-wrap').hidden = !l.length; const box = $('my-plans'); box.replaceChildren();
  for (const p of l) { const paid = p.payments.reduce((a, x) => a + x.amount, 0), bal = Math.max(0, p.target - paid), pct = Math.min(100, Math.round(paid / p.target * 100));
    const c = el('div', '', 'card pad'), h = el('div', '', 'line'); h.style.margin = '0'; const t = el('div'); t.append(el('span', p.id + ' · started ' + fmtDay(p.created), 'eyebrow'), el('h3', p.item)); h.append(t, el('span', bal ? pct + '% saved' : 'Fully paid', 'pill')); c.append(h);
    const pr = el('div', '', 'progress'), sp = el('span'); sp.style.width = pct + '%'; pr.append(sp); c.append(pr, line('Saved', money(paid)), line('Balance', money(bal)));
    if (p.id === newId) c.append(el('div', 'Send your plan to GasFika so we can match your payments.', 'note'));
    const acts = el('div', '', 'acts'); acts.style.marginTop = '12px';
    if (bal) { const f = el('form', '', 'plan-pay'), a = inp('number', { min: 10, required: true, value: p.amt, inputMode: 'numeric' }), code = inp('text', { required: true, maxLength: 12, placeholder: 'e.g. SLK4H7XQ2P' }); code.style.textTransform = 'uppercase'; const msg = el('p', '', 'msg');
      f.append(lab('Amount paid (KSh)', a), lab('M-Pesa code', code), el('button', 'Add payment', 'btn dark'));
      f.onsubmit = ev => { ev.preventDefault(); const amt = Number(a.value), cd = code.value.trim().toUpperCase(); if (!(amt > 0) || !/^[A-Z0-9]{10}$/.test(cd)) { msg.textContent = 'Enter the amount and the 10-character M-Pesa code from your SMS.'; return; }
        const all = myPlans(), x = all.find(i => i.id === p.id); if (x.payments.some(y => y.code === cd)) { msg.textContent = "You've already added this code."; return; } x.payments.push({ amount: amt, code: cd, at: new Date().toISOString() }); store.set('gf_plans', all); opsPlanPay(x, amt, cd); renderMyPlans(); toast('Payment added. Send it to GasFika to confirm.'); };
      c.append(f, msg); acts.append(link('Send plan on WhatsApp', waLink(planText(p)), 'btn wa sm', true)); const last = p.payments[p.payments.length - 1]; if (last) acts.append(link('Send last payment for confirmation', waLink(`Hello GasFika, Lipa Pole Pole payment for plan ${p.id}: ${money(last.amount)}, M-Pesa code ${last.code}.`), 'btn ghost sm', true)); }
    else acts.append(link('Request my delivery →', waLink(`Hello GasFika, my Lipa Pole Pole plan ${p.id} is fully paid (${money(paid)}). Please deliver ${p.item} to ${p.estate}, ${p.zone}. Phone ${showPhone(p.phone)}.`), 'btn wa', true));
    c.append(acts); box.append(c); }
  if (newId) $('my-plans-wrap').scrollIntoView({ behavior: 'smooth' }); }
function initPolePole() { ppProducts(); zoneOpts($('pp-zone'));
  ['pp-product', 'pp-zone', 'pp-amount'].forEach(i => $(i).addEventListener('input', renderPlanCalc)); $('pp-freq').addEventListener('change', () => { $('pp-amount').value = $('pp-freq').value === 'daily' ? 100 : 500; renderPlanCalc(); });
  $('ppform').addEventListener('submit', e => { e.preventDefault(); const m = $('pp-msg'), c = planCalc(), ph = normPhone($('pp-phone').value);
    if (c.amt < 50) { m.textContent = 'The smallest payment is KSh 50.'; return; } if (!ph) { m.textContent = 'Enter a valid M-Pesa number.'; return; } if ($('pp-name').value.trim().length < 2) { m.textContent = 'Enter your name.'; return; } if (!$('pp-estate').value.trim()) { m.textContent = 'Tell us where to deliver.'; return; } if (!$('pp-terms').checked) { m.textContent = 'Please tick to confirm how the plan works.'; return; }
    const p = { id: 'PP-' + rid(5), created: new Date().toISOString(), sku: c.p.sku, item: label(c.p), target: c.target, zone: $('pp-zone').value, estate: $('pp-estate').value.trim(), freq: c.freq, amt: c.amt, name: $('pp-name').value.trim(), phone: ph, payments: [] };
    const l = myPlans(); l.unshift(p); store.set('gf_plans', l); opsAddPlan(p); m.textContent = ''; renderMyPlans(p.id); }); }
RENDER['pole-pole'] = () => { $$('.till-steps').forEach(x => x.textContent = `M-Pesa → Lipa na M-Pesa → Buy Goods and Services → Till ${S().till} → amount → PIN. Then add the M-Pesa code to your plan here.`); prefill(); renderPlanCalc(); renderMyPlans(); };

/* weigh-in, saver coach, sticker */
function renderCoach() { const on = store.get('gf_coach', []), box = $('coach'); box.replaceChildren();
  for (const [k, t, pc] of COACH) { const l = el('label', '', 'check'), cb = inp('checkbox'); cb.checked = on.includes(k); cb.onchange = () => { const s2 = new Set(store.get('gf_coach', [])); cb.checked ? s2.add(k) : s2.delete(k); store.set('gf_coach', [...s2]); RENDER['my-gas'](); }; l.append(cb, el('span', `${t} · saves about ${Math.round(pc * 100)}%`)); box.append(l); }
  const u = getUse(), base = modelDays('6 kg', u, 1), now = modelDays('6 kg', u), g = gasStatus(), p = g && SHOP.products.find(x => x.brand === g.cur.brand && x.size === g.cur.size) || P('kgas-6');
  const perMonthBase = 30 / modelDays(p.size, u, 1) * p.price, perMonthNow = 30 / modelDays(p.size, u) * p.price, o = $('coach-out'); o.replaceChildren();
  const r = el('div', '', 'runout'); r.append(el('span', 'With these habits', 'small'), el('strong', now > base ? `+${now - base} days per 6 kg cylinder` : 'Tick a habit to see your savings'), el('span', now > base ? `About ${money(perMonthBase - perMonthNow)} saved a month on ${p.brand} ${p.size}` : '', 'small')); o.append(r); }
function initGasTools() {
  $('wform').addEventListener('submit', e => { e.preventDefault(); const o = $('w-out'); o.replaceChildren(); const now = Number($('w-now').value), tw = Number($('w-tw').value), g = gasStatus();
    if (!(now > 0) || !(tw > 0) || now < tw) { o.append(el('p', 'Enter both weights. The cylinder weight must be more than the TW.', 'msg')); return; }
    const kg = Math.round((now - tw) * 10) / 10, size = g ? parseFloat(g.cur.size) : (kg > 7 ? 13 : 6), pct = Math.min(100, Math.round(kg / size * 100)), kgDay = g ? size / g.e.days : KG_DAY[getUse().people] * getUse().use * coachFactor(), days = Math.round(kg / kgDay);
    const r = el('div', '', 'runout'); r.append(el('span', `${kg} kg of gas left · ${pct}% of a ${size} kg cylinder`, 'small'), el('strong', `About ${days} days of cooking`)); const ga = el('div', '', 'gauge'), sp = el('span'); sp.style.width = pct + '%'; ga.append(sp); r.append(ga);
    if (g) r.append(btn('Update my tracker with this', 'btn dark sm', () => { store.set('gf_weigh', { date: today(), kg }); RENDER['my-gas'](); toast('Tracker updated from your weigh-in'); window.scrollTo({ top: 0, behavior: 'smooth' }); })); o.append(r); });
  $('sticker-btn').onclick = () => { const g = gasStatus(), a = getAcct(); stickerPDF(g?.cur.brand || a?.brand || 'K-Gas', g?.cur.size || a?.size || '6 kg'); };
}
