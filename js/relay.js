'use strict';
/* ================= Order relay =================
   Sends new orders, buy-back requests, price alerts and tickets from any phone to the shop,
   and order updates between staff and rider phones, through a free ntfy.sh topic.
   Staff phones read the topic while signed in and add what arrives. Messages are kept by ntfy.sh for about 12 hours. */
if (!S().relayTopic) { S().relayTopic = 'gasfika-juja-q7k2m9x4'; saveShop(); }
const RELAY = { base: 'https://ntfy.sh/', last: store.get('gf_relay_since', ''), timer: null, ok: null };
const relayTopic = () => S().relayTopic;
const staffActive = () => { try { return !!(session.ok || accSess.ok || riderSess.get()); } catch { return false; } };
const r64e = s => btoa(unescape(encodeURIComponent(s))), r64d = s => decodeURIComponent(escape(atob(s)));
const relayOut = () => store.get('gf_relay_out', []), saveRelayOut = a => { try { store.set('gf_relay_out', a.slice(-60)); } catch {} };

/* ---------- sending ---------- */
async function relayPost(m) { const r = await fetch(RELAY.base + relayTopic(), { method: 'POST', body: m.text + '\n\nGFR1.' + r64e(JSON.stringify(m.data)), headers: { Title: m.title.replace(/[^\x20-\x7E]/g, ''), Tags: m.tags || 'fire', Priority: m.prio || '3' } }); if (!r.ok) throw new Error('relay ' + r.status); }
async function relayFlush() { if (!navigator.onLine) return; if (RELAY.busy) { RELAY.again = true; return; } RELAY.busy = true; try { await relayFlushNow(); } finally { RELAY.busy = false; if (RELAY.again) { RELAY.again = false; setTimeout(relayFlush, 50); } } }
async function relayFlushNow() { let a = relayOut(); for (const m of [...a]) { try { await relayPost(m); a = a.filter(x => x.key !== m.key); saveRelayOut(a); if (m.data.k === 'order') { markSent(m.data.d.id); RELAY.ok = true; relayStatus(); } } catch { RELAY.ok = navigator.onLine ? false : null; relayStatus(); break; } } }
function relaySend(kind, d, title, text, extra = {}) { const a = relayOut(), key = kind + ':' + (d.id || d._k || rid(6)) + ':' + (d._t || ''); if (a.some(x => x.key === key)) return; a.push({ key, title, text, data: { k: kind, d, t: Date.now() }, ...extra }); saveRelayOut(a); relayFlush(); }
addEventListener('online', relayFlush); setInterval(() => { if (relayOut().length) relayFlush(); }, 20000); setTimeout(relayFlush, 2500);
const orderSummary = o => [`${o.name} · ${showPhone(o.phone)}`, `${o.item}${o.qty > 1 ? ' x ' + o.qty : ''}${Object.keys(o.addons || {}).length ? ' + extras' : ''}`, `To: ${o.address}, ${o.zone}`, `When: ${o.slot || 'As soon as possible'}`, `Pay: ${({ mpesa: 'M-Pesa', cash: 'Cash', pamoja: 'Lipa Pamoja' })[o.pay] || o.pay}`, `Total: ${money(o.total)}`, o.note ? 'Note: ' + o.note : ''].filter(Boolean).join('\n');

/* new records from this phone, and order changes made by staff on this phone */
const PUBK = ['orders', 'buyback', 'alerts', 'tickets'], KNOWN_R = new Set(PUBK.flatMap(k => (OPS[k] || []).map(x => k + '/' + (x.id || x._k))));
const TRACK = ['status', 'rider', 'payment_state', 'paid_at', 'ref', 'pickedAt', 'deliveredAt', 'total', 'rewards', 'problem', 'emptyIn', 'cashIn', 'rating', 'reasons', 'comment'];
const fp = o => JSON.stringify(TRACK.map(k => o[k] ?? null)), SEEN_F = new Map((OPS.orders || []).map(o => [o.id, fp(o)]));
function relayScan() { const live = typeof SYNC !== 'undefined' && SYNC.state === 'live';
  for (const k of PUBK) for (const x of OPS[k] || []) { const id = x.id || x._k; if (!id || KNOWN_R.has(k + '/' + id)) continue; KNOWN_R.add(k + '/' + id); const t = x.created || x.at; if (t && Date.now() - new Date(t) > 6 * 36e5) continue;
    if (k === 'orders') { SEEN_F.set(id, fp(x)); relaySend('order', JSON.parse(JSON.stringify(x)), `New order ${id} - ${money(x.total)}`, orderSummary(x), { prio: x.emergency ? '5' : '4', tags: x.emergency ? 'rotating_light,fire' : 'fire' }); }
    else relaySend(k, JSON.parse(JSON.stringify(x)), ({ buyback: 'Buy-back request', alerts: 'Price alert request', tickets: 'Customer ticket' })[k] + ' ' + id, `${x.name || ''} ${x.phone ? showPhone(x.phone) : ''}`.trim(), { tags: 'bell' }); }
  if (live || !staffActive()) { RELAY.base0 = false; return; }
  if (!RELAY.base0) { RELAY.base0 = true; for (const o of OPS.orders || []) SEEN_F.set(o.id, fp(o)); return; }
  for (const o of OPS.orders || []) { const f = fp(o); if (SEEN_F.get(o.id) === f) continue; const first = !SEEN_F.has(o.id); SEEN_F.set(o.id, f); if (first) continue;
    const fields = Object.fromEntries(TRACK.filter(k => o[k] !== undefined).map(k => [k, o[k]])); const t = Date.now(); o._t = t;
    relaySend('upd', { id: o.id, f: fields, _t: t, by: whoName?.() || '' }, `Update ${o.id}: ${STN?.[o.status] || o.status}`, `${o.name} · ${STN?.[o.status] || o.status}${o.rider ? ' · ' + riderName(o.rider) : ''}`, { tags: 'package', prio: '2' }); } }
const _relayKick = window.syncKick; window.syncKick = function () { if (_relayKick) _relayKick(); try { relayScan(); } catch (e) { console.warn(e); } };

/* ---------- receiving on staff phones ---------- */
function applyRelay(m) { const i = String(m.message || '').lastIndexOf('GFR1.'); if (i < 0) return null; let p; try { p = JSON.parse(r64d(m.message.slice(i + 5).trim())); } catch { return null; } const d = p.d || {};
  if (p.k === 'order') { if (!/^GF-\d{6}-[A-Z0-9]{4}$/.test(d.id || '') || OPS.orders.some(o => o.id === d.id)) return null; const ph = normPhone(String(d.phone || '')); if (!ph) return null;
    const pr = d.sku ? P(d.sku) : null, o = { ...d, phone: ph, name: String(d.name || 'Customer').slice(0, 60), total: Number(d.total) || 0, fee: Number(d.fee) || 0, qty: Number(d.qty) || 0, unit: pr ? pr.price : d.unit || 0, cost: pr ? pr.cost : d.cost || 0, status: d.status || 'pending', source: d.source || 'Website' };
    OPS.orders.unshift(o); OPS.orders.sort((a, b) => String(b.created).localeCompare(String(a.created))); if (!OPS.customers.some(c => c.phone === ph)) OPS.customers.unshift({ name: o.name, phone: ph, zone: o.zone, joined: today() }); KNOWN_R.add('orders/' + o.id); SEEN_F.set(o.id, fp(o)); return { kind: 'order', o }; }
  if (p.k === 'upd') { const o = OPS.orders.find(x => x.id === d.id); if (!o || (o._t || 0) >= (d._t || 0)) return null; Object.assign(o, d.f || {}); o._t = d._t; SEEN_F.set(o.id, fp(o)); return { kind: 'upd', o }; }
  if (p.k === 'got') { const o = OPS.orders.find(x => x.id === d.id); if (!o || o.customerConfirmed || o.status === 'delivered') return null; o.customerConfirmed = true; return { kind: 'got', o }; }
  if (PUBK.includes(p.k)) { const id = d.id || d._k; OPS[p.k] = OPS[p.k] || []; if (!id || OPS[p.k].some(x => (x.id || x._k) === id)) return null; OPS[p.k].unshift(d); KNOWN_R.add(p.k + '/' + id); return { kind: p.k, d }; }
  return null; }
async function relayPoll() { clearTimeout(RELAY.timer); RELAY.timer = setTimeout(relayPoll, document.hidden ? 60000 : 20000); if (!staffActive() || !navigator.onLine) return;
  try { const since = RELAY.last || '12h', txt = await fetch(`${RELAY.base}${relayTopic()}/json?poll=1&since=${encodeURIComponent(since)}`, { cache: 'no-store' }).then(r => r.ok ? r.text() : ''); const got = [];
    for (const ln of txt.split('\n')) { if (!ln.trim()) continue; let m; try { m = JSON.parse(ln); } catch { continue; } if (m.event !== 'message') continue; RELAY.last = m.id; const r = applyRelay(m); if (r) got.push(r); }
    store.set('gf_relay_since', RELAY.last);
    if (got.length) { saveOps(); const news = got.filter(g => g.kind === 'order'); news.forEach(g => newOrderAlert(g.o)); if (got.some(g => g.kind !== 'order')) toast(`${got.length - news.length} update${got.length - news.length === 1 ? '' : 's'} from other phones`); const h = location.hash.slice(1); if (['admin', 'accounts', 'rider'].includes(h) && !document.activeElement?.matches?.('input,textarea,select')) RENDER[h]?.(); } }
  catch {} }
setTimeout(relayPoll, 1500); document.addEventListener('visibilitychange', () => { if (!document.hidden) relayPoll(); });

/* ---------- new-order alert for accounts and admin ---------- */
function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(.001, a.currentTime); g.gain.exponentialRampToValueAtTime(.3, a.currentTime + .02); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .5); o.start(); o.stop(a.currentTime + .5); } catch {} }
function newOrderAlert(o) { beep(); let box = $('order-alerts'); if (!box) { box = el('div', '', 'order-alerts'); box.id = 'order-alerts'; document.body.append(box); }
  const c = el('div', '', 'order-alert'); c.append(el('span', o.emergency ? 'URGENT ORDER' : 'New order', 'eyebrow'), el('b', `${o.name} · ${money(o.total)}`), el('span', `${o.item}${o.qty > 1 ? ' × ' + o.qty : ''} · ${o.zone}`, 'small'));
  const a = el('div', '', 'acts'); a.append(btn('View', 'btn sm', () => { c.remove(); if (session.ok) { location.hash = 'admin'; setTimeout(() => goTab?.('orders'), 100); } else if (accSess.ok) location.hash = 'accounts'; else location.hash = 'rider'; }), btn('Dismiss', 'btn ghost sm', () => c.remove())); c.append(a); box.prepend(c);
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification('New GasFika order', { body: `${o.name} · ${o.item} · ${money(o.total)}`, icon: 'img/icon-192.png', tag: o.id }); } catch {} }
function alertsCard() { const c = el('div', '', 'card pad sync-card'); c.append(el('span', 'Order alerts', 'eyebrow'), el('h3', 'Get told when a customer orders'), el('p', 'While GasFika is open and you are signed in, new orders appear here within about 20 seconds with a sound. For alerts on your phone even when the site is closed, install the free ntfy app and subscribe to the topic below.', 'small'));
  const t = el('div', '', 'relay-topic'); t.append(el('code', relayTopic()), btn('Copy', 'btn ghost sm', async () => { try { await navigator.clipboard.writeText(relayTopic()); toast('Topic copied'); } catch { toast(relayTopic()); } })); c.append(t);
  const a = el('div', '', 'acts'); if ('Notification' in window && Notification.permission !== 'granted') a.append(btn('Turn on alerts in this browser', 'btn sm', async () => { try { await Notification.requestPermission(); } catch {} RENDER[location.hash.slice(1)]?.(); }));
  a.append(link('Open alerts page ↗', RELAY.base + relayTopic(), 'btn ghost sm', true)); c.append(a); return c; }
const _relaySec = ADM.security; ADM.security = (b, a) => { _relaySec(b, a); b.prepend(alertsCard()); };
if (typeof ACC !== 'undefined' && ACC.settings) { const _accSet = ACC.settings; ACC.settings = (b, a) => { b.append(alertsCard()); _accSet(b, a); }; }

/* ---------- order page: no WhatsApp needed ---------- */
function relayStatus() { const s = $('relay-status'); if (!s) return; const o = window.LAST_ORDER, pend = o && relayOut().some(x => x.data.k === 'order' && x.data.d.id === o.id);
  s.className = 'relay-status ' + (!pend ? 'ok' : navigator.onLine ? 'wait' : 'off'); s.textContent = !pend ? 'Sent to the shop ✓' : navigator.onLine ? 'Sending to the shop…' : 'No internet. It sends by itself when you are back online.'; }
addEventListener('online', relayStatus); addEventListener('offline', relayStatus);
setInterval(() => { try { relayScan(); } catch {} }, 3000);
