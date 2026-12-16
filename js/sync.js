'use strict';
/* ================= Shared data for staff and riders (Claude artifact database) =================
   Customers on the public link have no access: their orders reach the shop on WhatsApp and staff add them here. */
const KINDS = ['orders', 'expenses', 'plans', 'biz', 'subs', 'customers', 'audit', 'shifts', 'fuel', 'resets', 'buyback', 'alerts', 'closings', 'mpesa', 'cashIns', 'tickets', 'chamas', 'redeems'];
const ASC_KINDS = new Set(['closings', 'shifts', 'fuel']);
const KEYF = { mpesa: 'code', closings: 'day', customers: 'phone' };
const SYNC = { db: null, state: 'local', synced: {}, shopJ: '', metaJ: '', out: new Map(store.get('gf_outbox', []).map(x => [x.p, x.d])), busy: new Set(), unsub: [], last: 0, timer: null, kick: null, err: '' };
const safeKey = k => String(k).replace(/[^A-Za-z0-9_\-.~:@+]/g, '-').replace(/^\.+$/, '_').slice(0, 150) || '_';
function keyOf(kind, x) { let k = x[KEYF[kind] || 'id']; if (k == null || k === '') { if (!x._k) x._k = rid(10); k = x._k; } return safeKey(k); }
const tOf = x => x.created || x.at || x.start || x.day || x.joined || '';
const sortKind = (kind, a) => a.sort((x, y) => ASC_KINDS.has(kind) ? tOf(x).localeCompare(tOf(y)) : tOf(y).localeCompare(tOf(x)));
const metaOf = () => ({ empties: OPS.empties || {}, winback: OPS.winback || {}, security: { approvals: OPS.security?.approvals || [], fails: (OPS.security?.fails || []).slice(0, 100), lastBackup: OPS.security?.lastBackup || null } });
const saveOut = () => { try { store.set('gf_outbox', [...SYNC.out].map(([p, d]) => ({ p, d }))); } catch {} };
const cache = () => { try { store.set('gf_ops', OPS); store.set('gf_shop', SHOP); } catch {} };

/* ---------- status pill ---------- */
function syncPill() { let p = $('sync-pill'); if (!p) { p = el('button', '', 'sync-pill'); p.id = 'sync-pill'; p.type = 'button'; p.onclick = () => { if (location.hash === '#admin' && typeof goTab === 'function') goTab('security'); }; document.body.append(p); }
  const n = SYNC.out.size, st = !navigator.onLine && SYNC.state === 'live' ? 'offline' : SYNC.state;
  const T2 = { local: ['This device only', 'off'], connecting: ['Connecting…', 'wait'], empty: ['Shared data not set up', 'wait'], live: [n ? `Saving ${n} change${n === 1 ? '' : 's'}…` : 'Live · shared', n ? 'wait' : 'on'], offline: [`Offline${n ? ' · ' + n + ' waiting' : ''}`, 'off'], error: ['Sync problem', 'off'] }[st] || ['', 'off'];
  p.textContent = T2[0]; p.className = 'sync-pill ' + T2[1]; p.title = SYNC.err || ''; }
setInterval(syncPill, 5000); addEventListener('online', () => { syncPill(); flush(); }); addEventListener('offline', syncPill);

/* ---------- pushing local changes ---------- */
function syncKick() { if (SYNC.state !== 'live') return; clearTimeout(SYNC.kick); SYNC.kick = setTimeout(diffPush, 350); }
function diffPush() { if (SYNC.state !== 'live') return;
  for (const kind of KINDS) { const arr = OPS[kind] || [], seen = new Set(), syn = SYNC.synced[kind] || (SYNC.synced[kind] = new Map());
    for (const x of arr) { const k = keyOf(kind, x); if (seen.has(k)) continue; seen.add(k); const j = JSON.stringify(x); if (syn.get(k) !== j) { syn.set(k, j); SYNC.out.set(`ops_${kind}/${k}`, JSON.parse(j)); } }
    for (const k of [...syn.keys()]) if (!seen.has(k)) { syn.delete(k); SYNC.out.set(`ops_${kind}/${k}`, null); } }
  const mj = JSON.stringify(metaOf()); if (mj !== SYNC.metaJ) { SYNC.metaJ = mj; SYNC.out.set('cfg/meta', JSON.parse(mj)); }
  const sj = JSON.stringify(SHOP); if (sj !== SYNC.shopJ) { SYNC.shopJ = sj; SYNC.out.set('cfg/shop', { shop: JSON.parse(sj), at: new Date().toISOString() }); }
  saveOut(); flush(); }
let FLUSHING = false;
async function flush() { if (!SYNC.db || FLUSHING || !navigator.onLine) { syncPill(); return; } FLUSHING = true; syncPill();
  try { while (SYNC.out.size) { const batch = [...SYNC.out.keys()].filter(p => !SYNC.busy.has(p)).slice(0, 4); if (!batch.length) break; let stop = false;
      await Promise.all(batch.map(async p => { const d = SYNC.out.get(p); SYNC.busy.add(p);
        try { const ref = SYNC.db.doc(p); if (d === null) await ref.delete(); else await ref.set(d); if (SYNC.out.get(p) === d) SYNC.out.delete(p); SYNC.last = Date.now(); SYNC.err = ''; }
        catch (e) { const c = e?.code || 'unavailable'; SYNC.err = (e?.message || c); if (c === 'invalid_argument' || c === 'transform_error') { SYNC.out.delete(p); console.warn('GasFika sync dropped', p, e); } else if (c === 'quota_exceeded') { SYNC.out.delete(p); toast('Shared data is full. Ask the owner to clear old records.'); } else stop = true; }
        finally { SYNC.busy.delete(p); } }));
      saveOut(); if (stop) { setTimeout(flush, 15000); break; } } }
  finally { FLUSHING = false; syncPill(); } }
setInterval(() => { if (SYNC.out.size) flush(); }, 20000);

/* ---------- receiving other devices' changes ---------- */
function refreshView() { clearTimeout(SYNC.timer); SYNC.timer = setTimeout(() => { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('[data-page]')) { SYNC.later = true; return; }
  const h = (location.hash.slice(1) || 'home').split('?')[0]; try { if (['admin', 'accounts', 'rider', 'home', 'offers', 'accessories', 'track'].includes(h) && RENDER[h]) RENDER[h](); renderPromoBar?.(); } catch (e) { console.warn(e); } syncPill(); }, 400); }
document.addEventListener('focusout', () => { if (SYNC.later) { SYNC.later = false; setTimeout(refreshView, 300); } });
function onKind(kind, snap) { const syn = new Map(), arr = [];
  for (const d of snap.docs) { const p = `ops_${kind}/${d.id}`; if (SYNC.out.has(p)) continue; const x = structuredClone(d.data()); syn.set(d.id, JSON.stringify(x)); arr.push(x); }
  for (const [p, d] of SYNC.out) if (p.startsWith(`ops_${kind}/`) && d) { arr.push(structuredClone(d)); syn.set(p.slice(kind.length + 5), JSON.stringify(d)); }
  sortKind(kind, arr); SYNC.synced[kind] = syn; if (!OPS[kind]) OPS[kind] = []; if (JSON.stringify(arr) !== JSON.stringify(OPS[kind])) { patchArr(OPS[kind], arr, x => keyOf(kind, x)); cache(); refreshView(); } }
/* patch in place so screens holding references keep working */
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function patchObj(t, s2) { for (const k of Object.keys(t)) if (!(k in s2)) delete t[k]; for (const [k, v] of Object.entries(s2)) { if (isObj(v) && isObj(t[k])) patchObj(t[k], v); else if (Array.isArray(v) && Array.isArray(t[k]) && v.every(isObj)) patchArr(t[k], v, x => x.id ?? x.sku ?? x.user ?? x.code ?? x.k ?? JSON.stringify(x)); else t[k] = structuredClone(v); } return t; }
function patchArr(t, s2, kf) { const by = new Map(t.filter(isObj).map(x => [kf(x), x])); const out = s2.map(v => { const e = by.get(kf(v)); return e ? patchObj(e, v) : structuredClone(v); }); t.splice(0, t.length, ...out); return t; }
function onMeta(snap) { if (!snap.exists || SYNC.out.has('cfg/meta')) return; const m = snap.data(); SYNC.metaJ = JSON.stringify(m); OPS.empties = patchObj(OPS.empties || {}, m.empties || {}); OPS.winback = patchObj(OPS.winback || {}, m.winback || {}); OPS.security = OPS.security || {}; Object.assign(OPS.security, structuredClone(m.security || {})); cache(); }
function onShop(snap) { if (!snap.exists || SYNC.out.has('cfg/shop')) return; const s = snap.data().shop; if (!s) return; const j = JSON.stringify(s); if (j === SYNC.shopJ) return; SYNC.shopJ = j; patchObj(SHOP, s); cache(); refreshView(); }
function subscribeAll() { if (SYNC.subs) return; SYNC.subs = true;
  for (const kind of KINDS) SYNC.unsub.push(SYNC.db.collection('ops_' + kind).onSnapshot(s => onKind(kind, s), e => { SYNC.err = e?.message || ''; SYNC.state = 'error'; syncPill(); }));
  SYNC.unsub.push(SYNC.db.doc('cfg/meta').onSnapshot(onMeta, () => {})); }

/* ---------- start ---------- */
async function startSync() { if (!window.claude?.use) { syncPill(); return; } let db = null; try { db = await window.claude.use('db'); } catch {} if (!db) { SYNC.state = 'local'; syncPill(); return; }
  SYNC.db = db; SYNC.state = 'connecting'; syncPill(); const slow = setTimeout(() => { if (SYNC.state === 'connecting') { SYNC.err = 'The shared data cannot be reached yet.'; syncPill(); } }, 10000);
  db.doc('cfg/shop').onSnapshot(snap => { if (snap.metadata.fromCache && !snap.exists) return; clearTimeout(slow);
    if (!snap.exists) { SYNC.state = 'empty'; syncPill(); refreshView(); return; }
    onShop(snap); if (SYNC.state !== 'live') { SYNC.state = 'live'; subscribeAll(); syncPill(); flush(); } }, e => { clearTimeout(slow); SYNC.state = 'local'; SYNC.err = e?.message || ''; syncPill(); }); }
setTimeout(startSync, 0);

/* ---------- first-time setup (owner, from Security) ---------- */
async function setupShared(fresh, prog) { if (!SYNC.db || SYNC.state !== 'empty') return; SYNC.state = 'setup';
  if (fresh) { for (const k of KINDS) OPS[k] = []; OPS.empties = {}; OPS.winback = {}; SHOP.riders.forEach(r => { r.active = true; }); logAudit({ what: 'Started shared data (fresh, no sample records)' }); }
  else logAudit({ what: 'Started shared data from this device, sample records included' });
  const jobs = []; for (const kind of KINDS) { const syn = SYNC.synced[kind] = new Map(); for (const x of OPS[kind] || []) { const k = keyOf(kind, x), j = JSON.stringify(x); if (syn.has(k)) continue; syn.set(k, j); jobs.push([`ops_${kind}/${k}`, JSON.parse(j)]); } }
  SYNC.metaJ = JSON.stringify(metaOf()); jobs.push(['cfg/meta', JSON.parse(SYNC.metaJ)]); cache();
  let done = 0, fail = 0; const run = async ([p, d]) => { for (let t = 0; t < 4; t++) { try { await SYNC.db.doc(p).set(d); return; } catch (e) { if (e?.code === 'invalid_argument' || e?.code === 'quota_exceeded') break; await new Promise(r => setTimeout(r, 1500 * (t + 1))); } } fail++; };
  for (let i = 0; i < jobs.length; i += 6) { await Promise.all(jobs.slice(i, i + 6).map(run)); done = Math.min(jobs.length, i + 6); prog?.(done, jobs.length); }
  if (fail) { SYNC.state = 'empty'; return fail; }
  SYNC.shopJ = JSON.stringify(SHOP); await SYNC.db.doc('cfg/shop').set({ shop: JSON.parse(SYNC.shopJ), at: new Date().toISOString() }); SYNC.state = 'live'; subscribeAll(); syncPill(); return 0; }
function syncCard() { const c = el('div', '', 'card pad sync-card'); c.append(el('span', 'Shared data', 'eyebrow'));
  const st = SYNC.state; if (st === 'live') { c.append(el('h3', 'Live: staff and riders share one set of records'), el('p', `${SYNC.out.size ? SYNC.out.size + ' change(s) waiting to save. ' : 'Everything is saved. '}${SYNC.last ? 'Last save ' + new Date(SYNC.last).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' }) + '. ' : ''}Changes made without internet are kept on the device and sent when it reconnects.`, 'small')); return c; }
  if (st === 'local') { c.append(el('h3', 'This device works on its own'), el('p', 'Shared data works when you open GasFika from its Claude link while signed in to Claude, and the owner has given you Contributor or Editor access. Until then, records stay on this device.', 'small')); return c; }
  if (st === 'connecting') { c.append(el('h3', 'Connecting to shared data…'), el('p', SYNC.err || 'This can take a few seconds.', 'small')); return c; }
  if (st === 'empty') { c.append(el('h3', 'Shared data is not set up yet'));
    if (meStaff()?.role !== 'admin') { c.append(el('p', 'The owner sets this up once from their admin Security page.', 'small')); return c; }
    c.append(el('p', 'Do this once, from the owner’s device. Every staff member and rider who opens GasFika signed in to Claude, with access you gave them, then shares the same orders, cash, stock and passwords.', 'small'));
    const m = el('p', '', 'msg'), pr = el('div', '', 'bar sync-bar'), fill = el('i'); pr.append(fill); pr.hidden = true; let armed = '';
    const go = fresh => async () => { if (armed !== String(fresh)) { armed = String(fresh); m.className = 'msg'; m.textContent = fresh ? 'Tap again to start fresh. Sample orders, customers and cash records on this device will be cleared.' : 'Tap again to upload this device’s records, sample data included.'; return; }
      pr.hidden = false; m.className = 'msg ok'; m.textContent = 'Uploading…'; const f2 = await setupShared(fresh, (d, n) => { fill.style.width = Math.round(d / n * 100) + '%'; m.textContent = `Uploading ${d} of ${n}…`; });
      if (f2) { m.className = 'msg'; m.textContent = `${f2} records did not save. Check your connection and try again.`; return; } m.textContent = 'Done. Shared data is live.'; toast('Shared data is live'); setTimeout(() => goTab('security'), 900); };
    const a = el('div', '', 'acts'); a.append(btn('Start fresh for real use', 'btn', go(true)), btn('Start with the sample data', 'btn ghost', go(false))); c.append(a, pr, m); return c; }
  c.append(el('h3', 'Shared data has a problem'), el('p', SYNC.err || 'Try reloading the page.', 'small')); return c; }
const _admSec = ADM.security; ADM.security = (b, a) => { b.append(syncCard()); _admSec(b, a); };
const _admDash2 = ADM.dash; ADM.dash = (b, a) => { _admDash2(b, a); if (SYNC.state === 'empty' && meStaff()?.role === 'admin') { const n = el('div', '', 'close-banner'); n.append(el('div')); n.firstChild.append(el('b', 'Set up shared data'), el('span', 'So riders and accounts see the same orders as you.', 'small')); n.append(btn('Set up →', 'btn sm', () => goTab('security'))); b.prepend(n); } };

/* ================= WhatsApp orders into shared data ================= */
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function orderCode(o) { const r = webOrderRecord(o); delete r.unit; delete r.cost; delete r.status; delete r.rider; delete r.payment_state; delete r.paid_at; delete r.ref; delete r.source;
  for (const k of Object.keys(r)) if (r[k] == null || r[k] === '' || r[k] === false || (typeof r[k] === 'object' && !Array.isArray(r[k]) && !Object.keys(r[k]).length)) delete r[k];
  if (o.wantPoints) r.wantPoints = 1; return 'GF1.' + b64e(JSON.stringify(r)); }
function readOrderCode(text) { const m = String(text).match(/GF1\.([A-Za-z0-9_-]{20,})/); if (!m) return null; try { const r = JSON.parse(b64d(m[1])); return r && typeof r === 'object' && /^GF-\d{6}-[A-Z0-9]{4}$/.test(r.id || '') ? r : null; } catch { return null; } }
function importCard() { const d = el('details', '', 'card pad import-card'); d.append(el('summary', 'Add a customer order from WhatsApp'));
  const ta = el('textarea'); ta.placeholder = 'Paste the whole WhatsApp order message here'; ta.rows = 5; const out = el('div'), m = el('p', '', 'msg');
  const read = () => { out.replaceChildren(); m.textContent = ''; const r = readOrderCode(ta.value); if (!ta.value.trim()) return; if (!r) { m.textContent = 'No GasFika order code found. Paste the full message, including the line that starts with "Shop code".'; return; }
    if (OPS.orders.some(o => o.id === r.id)) { m.className = 'msg ok'; m.textContent = `${r.id} is already in the orders.`; return; }
    const p = r.sku ? P(r.sku) : null, ph = normPhone(String(r.phone || '')), exp = (p ? p.price * (r.qty || 1) : 0) + (Number(r.fee) || 0); if (!ph) { m.textContent = 'The phone number in this order is not valid.'; return; }
    const warn = p && Number(r.total) < exp * .8 ? `Check the price: ${money(r.total)} is well below the usual ${money(exp)} for this order.` : '';
    const box = el('div', '', 'import-prev'); box.append(line('Order', r.id), line('Customer', `${String(r.name || '').slice(0, 60)} · ${showPhone(ph)}`), line('Item', `${String(r.item || 'Accessories').slice(0, 60)}${r.qty > 1 ? ' × ' + r.qty : ''}`), line('Deliver to', `${String(r.address || '').slice(0, 80)}, ${String(r.zone || '')}`), line('When', String(r.slot || 'As soon as possible')), line('Total', money(Number(r.total) || 0), 'total'));
    if (r.wantPoints) box.append(el('p', 'The customer wants to use Moto points. Apply them under Loyalty.', 'pill gold')); if (warn) box.append(el('p', warn, 'msg'));
    box.append(btn('Add to orders', 'btn', () => { const o = { ...r, phone: ph, name: String(r.name || 'Customer').slice(0, 60), total: Number(r.total) || 0, fee: Number(r.fee) || 0, qty: Number(r.qty) || 0, unit: p ? p.price : 0, cost: p ? p.cost : 0, status: 'pending', rider: '', payment_state: 'unpaid', paid_at: null, ref: '', source: 'WhatsApp' };
      OPS.orders.unshift(o); if (!OPS.customers.some(c => c.phone === ph)) OPS.customers.unshift({ name: o.name, phone: ph, zone: o.zone, joined: today() }); audit(`Added WhatsApp order ${o.id}`); saveOps(); toast(`${o.id} added`); drawTab(); })); out.append(box); };
  ta.addEventListener('input', read); d.append(el('p', 'Customers send their order on WhatsApp. Paste the message to add it here, so riders and accounts see it too.', 'small'), ta, m, out); return d; }
/* website orders now arrive through the order relay (relay.js); the paste-in card is no longer shown */

/* ================= Moto Rewards counted on the phone number (staff side) ================= */
OPS.redeems = OPS.redeems || [];
const isBizOrder = o => o.source === 'Business supply' || o.address === 'Business account';
const kgOfOrder = o => { const m = /(\d+) kg/.exec(o.item || ''); return m ? parseInt(m[1]) * (o.qty || 1) : 0; };
const tierFor = kg => [...TIERS()].reverse().find(t => kg >= t.from);
function member(phone) { const os = OPS.orders.filter(o => o.phone === phone && !isBizOrder(o)), done = os.filter(o => o.status === 'delivered'), kg = done.reduce((a, o) => a + kgOfOrder(o), 0);
  const earned = Math.round(kg * S().ptsPerKg) + done.filter(o => o.early).length * S().earlyBonus, used = (OPS.redeems || []).filter(r => r.phone === phone).reduce((a, r) => a + r.points, 0);
  const free = done.filter(o => o.stampFree).length, stampsN = Math.max(0, done.filter(o => !o.stampFree).length - free * S2().stampsFor), t = tierFor(kg);
  return { phone, name: (os[0] || {}).name || 'Customer', orders: os.length, delivered: done.length, kg, earned, used, balance: Math.max(0, earned - used), tier: t, stamps: stampsN, monthFirst: !os.some(o => o.status !== 'cancelled' && String(o.created).slice(0, 7) === today().slice(0, 7) && o.status === 'delivered') }; }
function balanceText(m) { return `Habari ${m.name.split(' ')[0]}! Your GasFika Moto Rewards on ${showPhone(m.phone)}:\n• Points: ${m.balance} (${S().redeemPts} points = ${money(S().redeemKsh)} off)\n• Level: ${m.tier.k}${m.tier.k !== 'Jiko Master' ? ` · ${Math.max(0, (TIERS()[TIERS().indexOf(TIERS().find(t => t.k === m.tier.k)) + 1]?.from || 0) - m.kg)} kg to the next level` : ''}\n• Stamp card: ${Math.min(m.stamps, S2().stampsFor)} of ${S2().stampsFor}${m.stamps >= S2().stampsFor ? ' · your next delivery is free!' : ''}\nReply "use my points" with your next order.`; }
function applyReward(o, label, ksh, extra = {}) { o.rewards = o.rewards || []; o.rewards.push({ label, ksh, at: new Date().toISOString() }); o.total = Math.max(0, o.total - ksh); Object.assign(o, extra); audit(`Reward on ${o.id}: ${label} (−${money(ksh)})`); }
function rewardsDue() { const rows = []; for (const o of OPS.orders) { if (!['pending', 'confirmed', 'out_for_delivery'].includes(o.status) || isBizOrder(o)) continue; const m = member(o.phone), got = new Set((o.rewards || []).map(r => r.label.split(':')[0])), opts = [];
    if (o.fee > 0 && m.stamps >= S2().stampsFor && !got.has('Stamp card')) opts.push(['Stamp card: free delivery', o.fee, { stampFree: true }]);
    else if (o.fee > 0 && m.tier.k !== 'Cheche' && m.monthFirst && !got.has('Moto first delivery')) opts.push(['Moto first delivery: free this month', o.fee, {}]);
    if (o.safety && m.tier.k === 'Jiko Master' && !got.has('Jiko Master')) opts.push(['Jiko Master: free safety check', S().safetyFee, {}]);
    const blocks = Math.floor(m.balance / S().redeemPts); if (blocks > 0 && !got.has('Moto points')) { const n = Math.min(blocks, Math.floor(o.total / S().redeemKsh)); if (n > 0) opts.push([`Moto points: ${n * S().redeemPts} pts${o.wantPoints ? ' (asked)' : ''}`, n * S().redeemKsh, { pts: n * S().redeemPts }]); }
    if (!opts.length && o.wantPoints) opts.push(['No points yet', 0, {}]); if (opts.length) rows.push({ o, m, opts }); } return rows; }
const _admLoy = ADM.loyalty; ADM.loyalty = (b, a) => {
  const due = rewardsDue(), c = el('div', '', 'card chart'); c.append(el('h3', `Rewards to apply on open orders (${due.length})`), el('p', 'Rewards follow the customer’s phone number. Apply them before the rider leaves, then tell the customer the new total.', 'small'));
  if (!due.length) c.append(el('p', 'Nothing due right now.', 'small'));
  for (const { o, m, opts } of due.slice(0, 20)) { const r = el('div', '', 'att'); r.append(el('i'), el('div')); r.lastChild.append(el('b', `${o.id} · ${o.name} · ${money(o.total)}`), el('span', `${m.tier.k} · ${m.balance} points · ${Math.min(m.stamps, S2().stampsFor)}/${S2().stampsFor} stamps`, 'small'));
    const ac = el('div', '', 'acts'); for (const [label, ksh, extra] of opts) ac.append(!ksh ? el('span', `Asked to use points, but has ${m.balance}. Let them know.`, 'small') : btn(`${label} · −${money(ksh)}`, 'btn dark sm', () => { const ex = { ...extra }; delete ex.pts; applyReward(o, label, ksh, ex); if (extra.pts) OPS.redeems.unshift({ id: 'RD-' + rid(5), phone: o.phone, points: extra.pts, ksh, order: o.id, at: new Date().toISOString(), by: meStaff()?.name || 'Admin' }); saveOps(); toast('Reward applied'); drawTab(); }));
    ac.append(link('Tell customer', 'https://wa.me/254' + o.phone.slice(1) + '?text=' + encodeURIComponent(`Habari ${o.name.split(' ')[0]}, good news: your GasFika order ${o.id} now costs ${money(o.total)} after your rewards.`), 'btn wa sm', true)); r.lastChild.append(ac); c.append(r); }
  b.append(c);
  const s = el('div', '', 'card chart'), q = inp('search', { placeholder: 'Find a customer by phone or name' }), out = el('div'); s.append(el('h3', 'Look up a customer’s points'), q, out);
  const draw = () => { out.replaceChildren(); const t = q.value.trim().toLowerCase(), np = normPhone(t); if (t.length < 3) { out.append(el('p', 'Type at least 3 characters. Customers ask for their balance on WhatsApp.', 'small')); return; }
    const phones = [...new Set(OPS.orders.filter(o => !isBizOrder(o) && (o.phone === np || o.phone.includes(t.replace(/\D/g, '') || '@') || String(o.name).toLowerCase().includes(t))).map(o => o.phone))].slice(0, 8);
    if (!phones.length) { out.append(el('p', 'No customer found.', 'small')); return; }
    out.append(table(['Customer', 'Delivered', 'Kg', 'Level', 'Points', 'Stamps', ''], phones.map(ph => { const m = member(ph); return [`${m.name} · ${showPhone(ph)}`, String(m.delivered), String(m.kg), m.tier.k, String(m.balance), `${Math.min(m.stamps, S2().stampsFor)}/${S2().stampsFor}`, link('Send balance', 'https://wa.me/254' + ph.slice(1) + '?text=' + encodeURIComponent(balanceText(m)), 'btn wa sm', true)]; }))); };
  q.addEventListener('input', draw); draw(); b.append(s);
  const rd = (OPS.redeems || []).slice(0, 12); if (rd.length) b.append(el('h3', 'Points used recently'), table(['When', 'Customer', 'Points', 'Value', 'Order', 'By'], rd.map(r => [fmtDay(r.at), showPhone(r.phone), String(r.points), money(r.ksh), r.order, r.by])));
  _admLoy(b, a); };
