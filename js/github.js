'use strict';
/* GitHub Pages build: prices, stock, promotions, delivery fees and contacts come from data/shop.json (edit it on GitHub).
   Staff, accounts and riders sign in here with sample data kept on each device. */
/* repair sign-in details saved by an earlier version of this page */
(function () { let ch = false; for (const r of SHOP.riders) { const d = DEFAULT_SHOP.riders.find(x => x.id === r.id); if (d && d.pin && !r.pin && !r.sha && !r.salt) { r.pin = d.pin; ch = true; } }
  for (const k of ['passHash', 'accHash', 'recHash']) if (!S()[k] && DEFAULT_SHOP.settings[k]) { S()[k] = DEFAULT_SHOP.settings[k]; ch = true; }
  if (SHOP.staff) for (const s of SHOP.staff) if (!s.sha && !s.salt) { s.sha = s.role === 'admin' ? S().passHash : S().accHash; s.mustChange = true; ch = true; }
  if (ch) saveShop(); })();
(async () => { try { const r = await fetch('data/shop.json?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const d = await r.json();
  for (const k of ['products', 'accessories', 'promos', 'zones']) if (Array.isArray(d[k]) || (d[k] && typeof d[k] === 'object')) SHOP[k] = d[k];
  if (d.settings) Object.assign(SHOP.settings, d.settings); try { store.set('gf_shop', SHOP); } catch {}
  renderPromoBar?.(); renderHours?.(); const h = (location.hash.slice(1) || 'home').split('?')[0]; if (!['order', 'signup', 'sell', 'admin', 'accounts', 'rider'].includes(h) && RENDER[h]) RENDER[h](); else if (h === 'order') { segs?.(); summary?.(); } applyLang?.(); } catch (e) { console.warn('Could not load data/shop.json', e); } })();
