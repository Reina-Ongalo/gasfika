'use strict';
/* ================= GitHub Pages build =================
   Prices, stock, promotions, delivery fees and contacts come from data/shop.json (edit it on GitHub).
   Staff, accounts and riders work on the Claude link, where records are shared. */
const STAFF_URL = 'https://claude.ai/artifact/QBqsPBpFTvtuJiiLwPSuvw';
const fixStaffLinks = () => document.querySelectorAll('a[href="#rider"], a[href="#admin"], a[href="#accounts"], a.staff').forEach(a => { a.href = STAFF_URL; a.target = '_blank'; a.rel = 'noopener'; });
fixStaffLinks(); setTimeout(fixStaffLinks, 0); addEventListener('load', fixStaffLinks); addEventListener('hashchange', () => setTimeout(fixStaffLinks, 50));
for (const k of ['admin', 'rider', 'accounts']) RENDER[k] = () => { const s = $(k); if (s.dataset.gh) return; s.dataset.gh = '1'; s.replaceChildren();
  const w = el('div', '', 'wrap'), c = el('div', '', 'card pad narrow'); c.style.margin = '60px auto'; c.append(el('span', k === 'rider' ? 'Riders' : 'Staff', 'eyebrow'), el('h2', k === 'rider' ? 'Rider sign in has moved' : 'Staff sign in has moved'), el('p', 'Staff and riders work on the GasFika back office, where orders, cash and jobs are shared between phones. Open it signed in to your Claude account.', 'muted'), link('Open the back office ↗', STAFF_URL, 'btn', true), el('p', '', 'small'));
  c.lastChild.append(link('← Back to the shop', '#home')); w.append(c); s.append(w); };
(async () => { try { const r = await fetch('data/shop.json?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const d = await r.json();
  for (const k of ['products', 'accessories', 'promos', 'zones']) if (Array.isArray(d[k]) || (d[k] && typeof d[k] === 'object')) SHOP[k] = d[k];
  if (d.settings) Object.assign(SHOP.settings, d.settings); try { store.set('gf_shop', SHOP); } catch {}
  renderPromoBar?.(); renderHours?.(); const h = (location.hash.slice(1) || 'home').split('?')[0]; if (!['order', 'signup', 'sell'].includes(h) && RENDER[h]) RENDER[h](); else if (h === 'order') { segs?.(); summary?.(); } applyLang?.(); } catch (e) { console.warn('Could not load data/shop.json', e); } })();
