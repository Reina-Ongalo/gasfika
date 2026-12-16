'use strict';
/* ================= start ================= */
$('menu-btn').onclick = () => { const o = $('links').classList.toggle('open'); $('menu-btn').setAttribute('aria-expanded', String(o)); };
$$('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.lang));
$('foot-wa').href = waLink('Hello GasFika'); $('foot-wa').textContent = S().waShow; $('foot-till').textContent = 'Buy Goods Till ' + S().till;
$$('.till-txt').forEach(x => x.textContent = `Pay to Till ${S().till} when the rider arrives`);
[$('zone'), $('b-zone')].forEach(s => zoneOpts(s));
initOrder(); initMyGas(); initAccount(); initPolePole(); initBusiness(); initAdminLogin();
{ const a = getAcct(); if (a) { $('nav-acct').textContent = T('Account', 'Akaunti'); if (CART.kind === 'refill' && brands().includes(a.brand) && !store.get('gf_cart_set', false)) { CART.brand = a.brand; CART.size = a.size; CART.sku = null; } } }
initGasTools(); initChama(); initHelp(); initRider(); initAccounts(); initHours();
$('tips').replaceChildren(...S().tips.map((v, i) => { const l = el('label', '', 'tipopt'), r = inp('radio'); r.name = 'tip'; r.value = v; r.checked = i === 0; r.onchange = summary; l.append(r, el('span', v ? money(v) : 'No tip')); return l; }));
$('is-gift').addEventListener('change', () => { $('gift-box').hidden = !$('is-gift').checked; });
$('tradein').addEventListener('change', summary); $('trade-fee').textContent = '−' + money(S().tradeIn);
applyStaffLink(); renderPromoBar(); applyLang(); route(true);
