'use strict';
/* ================= business supply ================= */
const KG_MEAL = { hotel: .045, restaurant: .04, school: .025, hostel: .03, other: .04 };
function bizPlan() {
  const type = $('bz-type').value, meals = Math.max(10, Number($('bz-meals').value) || 0), days = Number($('bz-days').value), brand = $('bz-brand').value;
  const p = SHOP.products.find(x => x.kind === 'business' && x.brand === brand) || SHOP.products.find(x => x.kind === 'business');
  const kgDay = meals * KG_MEAL[type], kgWeek = kgDay * days, perMonth = kgWeek * 52 / 12 / 50;
  let every, qty; if (kgWeek >= 50) { every = 7; qty = Math.ceil(kgWeek / 50); } else { qty = 1; every = Math.max(3, Math.floor(50 / kgDay * 7 / days)); }
  const unit = Math.round(p.price * (1 - S().bizDiscount / 100)), month = Math.round(perMonth * unit);
  return { type, meals, days, p, kgDay, kgWeek, every, qty, unit, month, perMonth };
}
function bizCal(every) { const cal = el('div', '', 'cal'); const start = new Date(); for (let i = 0; i < 14; i++) { const d = new Date(start); d.setDate(d.getDate() + i); const drop = i % every === 1 % every; const c = el('div', String(d.getDate()), drop ? 'drop' : ''); c.title = fmtDay(d); cal.append(c); } return cal; }
function renderBizCalc() { const r = bizPlan(), o = $('bz-out'); o.replaceChildren();
  o.append(el('span', 'Your supply plan', 'eyebrow'), el('div', `${r.qty} × 50 kg every ${r.every === 7 ? 'week' : r.every + ' days'}`, 'big'), el('p', `About ${Math.round(r.kgWeek)} kg of gas a week for ${r.meals} meals a day, ${r.days} days a week. Plus 1 full standby cylinder kept on site.`, 'small'));
  o.append(line(`${r.p.brand} 50 kg (business price)`, money(r.unit)), line('Business discount', S().bizDiscount + '%'), line('Scheduled delivery', 'Free'), line('Estimated per month', money(r.month), 'total'));
  o.append(el('p', 'Next two weeks, delivery days in orange:', 'small'), bizCal(r.every)); }
RENDER.business = () => { $('biz-why-disc').textContent = `${S().bizDiscount}% off every cylinder and free delivery on every scheduled drop.`; renderBizCalc(); renderBizAcct(); };
function renderBizAcct() { const b = store.get('gf_biz', null), box = $('biz-acct'); box.replaceChildren(); if (!b) return;
  const c = el('div', '', 'card pad'); c.style.marginTop = '30px'; const top = el('div', '', 'line'); top.style.alignItems = 'start'; const t = el('div'); t.append(el('span', 'Business account · ' + (b.approved ? 'active' : 'awaiting approval'), 'eyebrow'), el('h2', b.name)); top.append(t, el('span', b.approved ? 'Active' : 'Pending', 'pill' + (b.approved ? '' : ' warn'))); c.append(top);
  const nx = D(b.start); while (dayKey(nx) < today()) nx.setDate(nx.getDate() + b.every);
  const k = el('div', '', 'kpis'); [['Next delivery', fmtDay(nx)], ['Each delivery', `${b.qty} × 50 kg ${b.brand}`], ['Per month (est.)', money(b.month), 1], ['Billing', b.bill]].forEach(([a, v, hl]) => { const x = el('div', '', 'card kpi' + (hl ? ' hl' : '')); x.append(el('span', a), el('strong', v)); k.append(x); }); c.append(k);
  const acts = el('div', '', 'acts'); acts.append(link('Emergency top-up', waLink(`PRIORITY · ${b.name}: we need an emergency 50 kg top-up now. Contact ${b.contact}, ${showPhone(b.phone)}. ${b.loc}`), 'btn', true), link('Change schedule', waLink(`Hello GasFika, ${b.name} would like to change our supply schedule (currently ${b.qty} × 50 kg every ${b.every} days).`), 'btn ghost', true), btn('Remove from this phone', 'btn ghost', () => { store.set('gf_biz', null); renderBizAcct(); })); c.append(acts); box.append(c); }
function initBusiness() {
  $('bz-brand').replaceChildren(...[...new Set(SHOP.products.filter(p => p.kind === 'business').map(p => p.brand))].map(b => opt(b, b))); zoneOpts($('bz-zone'));
  ['bz-type', 'bz-meals', 'bz-days', 'bz-brand'].forEach(i => $(i).addEventListener('input', renderBizCalc));
  $('bizform').addEventListener('submit', e => { e.preventDefault(); const m = $('bz-msg'), ph = normPhone($('bz-phone').value);
    if ($('bz-name').value.trim().length < 2) { m.textContent = 'Enter the business name.'; return; } if ($('bz-contact').value.trim().length < 2) { m.textContent = 'Enter a contact person.'; return; } if (!ph) { m.textContent = 'Enter a valid mobile number.'; return; } if (!$('bz-loc').value.trim()) { m.textContent = 'Tell us where to deliver.'; return; } if (!$('bz-terms').checked) { m.textContent = 'Please agree to the supply terms.'; return; }
    const r = bizPlan(); const b = { id: 'BZ-' + rid(4), name: $('bz-name').value.trim(), contact: $('bz-contact').value.trim(), phone: ph, kra: $('bz-kra').value.trim().toUpperCase(), loc: $('bz-loc').value.trim(), zone: $('bz-zone').value, type: r.type, meals: r.meals, days: r.days, brand: r.p.brand, sku: r.p.sku, qty: r.qty, every: r.every, unit: r.unit, month: r.month, bill: $('bz-bill').value, time: $('bz-time').value, start: dayKey(Date.now() + 864e5), approved: false, created: today() };
    store.set('gf_biz', b); opsAddBiz(b); m.textContent = '';
    const txt = [`Hello GasFika, ${b.name} would like a business supply account.`, `Type: ${$('bz-type').selectedOptions[0].text}, about ${b.meals} meals a day, ${b.days} days a week`, `Plan: ${b.qty} × 50 kg ${b.brand} every ${b.every} days + 1 standby`, `Est. per month: ${money(b.month)}`, `Billing: ${b.bill}, deliveries ${b.time}`, `Contact: ${b.contact}, ${showPhone(b.phone)}`, b.kra ? 'KRA PIN: ' + b.kra : '', 'Location: ' + b.loc + ' (' + b.zone + ')'].filter(Boolean).join('\n');
    renderBizAcct(); const n = el('div', '', 'note green'); n.append(el('strong', 'Almost done: send your request so we can visit and set up your standby cylinder. '), link('Send on WhatsApp →', waLink(txt), '', true)); $('biz-acct').prepend(n); window.scrollTo({ top: $('biz-acct').offsetTop - 100, behavior: 'smooth' }); });
}
