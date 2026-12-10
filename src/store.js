import { FAC, MEDS, initInv } from './data.js';
import { NEUTRAL, analyze, validateTransfer, applyTransfer } from './engine.js';

const KEY = 'vitalink-v1';
const MAX_RECORDS = 500;
const ids = values => new Set(values.map(value => value.id));
const facilityIds = ids(FAC);
const medicineIds = ids(MEDS);
const finiteInt = value => Number.isSafeInteger(value) && value >= 0;

export const fresh = () => ({ inv: initInv(), transfers: [], orders: [], sim: { ...NEUTRAL }, msg: null, n: 1 });

function validInventory(inv) {
  if (!inv || typeof inv !== 'object' || Array.isArray(inv)) return false;
  return FAC.every(f => inv[f.id] && typeof inv[f.id] === 'object' && MEDS.every(m => {
    const batches = inv[f.id][m.id];
    return Array.isArray(batches) && batches.length <= 100 && new Set(batches.map(b => b?.id)).size === batches.length &&
      batches.every(b => b && typeof b.id === 'string' && b.id.length <= 100 && finiteInt(b.qty) && b.qty <= 1_000_000 && finiteInt(b.exp) && b.exp <= 100_000);
  }));
}

function validRecords(records, kind) {
  if (!Array.isArray(records) || records.length > MAX_RECORDS) return false;
  const seen = new Set();
  return records.every(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || item.id.length > 80 || seen.has(item.id)) return false;
    seen.add(item.id);
    const med = MEDS.find(m => m.id === item.m);
    if (!facilityIds.has(item.f) || !med || !finiteInt(item.qty) || item.qty < 1 || item.qty > 1_000_000) return false;
    if (kind === 'orders') return item.sup === med.sup && item.lead === med.lead && ['confirmed', 'received'].includes(item.status);
    return facilityIds.has(item.from) && facilityIds.has(item.to) && item.from !== item.to &&
      ['approved', 'completed', 'rejected'].includes(item.status) && Array.isArray(item.picks) && item.picks.length <= 100 &&
      new Set(item.picks.map(p => p?.id)).size === item.picks.length &&
      item.picks.every(p => p && typeof p.id === 'string' && finiteInt(p.qty) && p.qty > 0 && finiteInt(p.exp)) &&
      (item.status === 'rejected' || item.picks.reduce((sum, p) => sum + p.qty, 0) === item.qty);
  });
}

function validSim(sim) {
  return sim && typeof sim === 'object' && Number.isFinite(sim.demand) && sim.demand >= 1 && sim.demand <= 3 &&
    Number.isFinite(sim.delay) && sim.delay >= 0 && sim.delay <= 10 &&
    (sim.med === 'ALL' || medicineIds.has(sim.med)) && (sim.fac === 'ALL' || facilityIds.has(sim.fac));
}

function isValid(parsed) {
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) && validInventory(parsed.inv) &&
    validRecords(parsed.transfers, 'transfers') && validRecords(parsed.orders, 'orders') && validSim(parsed.sim);
}

function restore(parsed) {
  const base = fresh();
  const nextId = [...parsed.transfers, ...parsed.orders].reduce((next, item) => {
    const match = /^(?:T|PO)(\d+)$/.exec(item.id);
    return match ? Math.max(next, Number(match[1]) + 1) : next;
  }, 1);
  const n = Number.isSafeInteger(parsed.n) && parsed.n > 0 ? Math.max(parsed.n, nextId) : nextId;
  return { ...base, inv: parsed.inv, transfers: parsed.transfers, orders: parsed.orders, sim: parsed.sim, n };
}

export const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    if (raw.length > 2_000_000) { localStorage.removeItem(KEY); return fresh(); }
    const parsed = JSON.parse(raw);
    if (!isValid(parsed)) { localStorage.removeItem(KEY); return fresh(); }
    return restore(parsed);
  } catch {
    try { localStorage.removeItem(KEY); } catch { /* Storage may be unavailable. */ }
    return fresh();
  }
};

export const save = state => {
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, msg: null })); return true; }
  catch { return false; }
};

const ok = (s, text, patch = {}) => ({ ...s, ...patch, msg: { ok: true, text } });
const no = (s, text) => ({ ...s, msg: { ok: false, text } });
function appendRecord(records, record, activeStatuses) {
  const next = [...records, record];
  while (next.length > MAX_RECORDS) {
    const oldestHistory = next.findIndex(item => !activeStatuses.includes(item.status));
    if (oldestHistory < 0) return null;
    next.splice(oldestHistory, 1);
  }
  return next;
}

export function reducer(s, a) {
  if (!a || typeof a.type !== 'string') return s;
  switch (a.type) {
    case 'approve': {
      const r = a.rec;
      if (!r || !facilityIds.has(r.from) || !facilityIds.has(r.to) || !medicineIds.has(r.m) || r.from === r.to ||
          !finiteInt(r.qty) || r.qty < 1 || !Array.isArray(r.picks) || !r.picks.length || r.picks.length > 100 ||
          r.picks.some(p => !p || !finiteInt(p.qty) || p.qty < 1 || !finiteInt(p.exp))) return no(s, 'Invalid transfer recommendation.');
      const current = s.transfers.filter(t => t.status === 'approved' && t.from === r.from && t.m === r.m)
        .reduce((sum, t) => sum + t.qty, 0);
      const row = analyze(s).find(x => x.f === r.from && x.m === r.m);
      if (!row || row.stock - current - r.qty < row.safety) return no(s, 'Transfer would breach source safety stock.');
      const reserved = new Map();
      s.transfers.filter(t => t.status === 'approved' && t.from === r.from && t.m === r.m)
        .forEach(t => t.picks.forEach(p => reserved.set(p.id, (reserved.get(p.id) || 0) + p.qty)));
      if (new Set(r.picks.map(p => p.id)).size !== r.picks.length || r.picks.reduce((sum, p) => sum + p.qty, 0) !== r.qty || r.picks.some(p => {
        const batch = s.inv[r.from][r.m].find(b => b.id === p.id);
        return !batch || batch.qty - (reserved.get(p.id) || 0) < p.qty || batch.exp !== p.exp || batch.exp <= 0;
      })) return no(s, 'Transfer batches are no longer available. Refresh recommendations and try again.');
      const t = { id: `T${s.n}`, from: r.from, to: r.to, m: r.m, qty: r.qty, picks: r.picks, status: 'approved' };
      const transfers = appendRecord(s.transfers, t, ['approved']);
      if (!transfers) return no(s, 'Transfer history is full of pending actions. Complete some transfers before approving more.');
      return ok(s, `Transfer ${t.id} approved. Complete it to move stock.`, { transfers, n: s.n + 1 });
    }
    case 'reject': {
      const r = a.rec;
      if (!r || !facilityIds.has(r.from) || !facilityIds.has(r.to) || !medicineIds.has(r.m) || r.from === r.to || !finiteInt(r.qty) || r.qty < 1) return no(s, 'Invalid transfer recommendation.');
      const transfers = appendRecord(s.transfers, { id: `T${s.n}`, from: r.from, to: r.to, m: r.m, qty: r.qty, picks: [], status: 'rejected' }, ['approved']);
      if (!transfers) return no(s, 'Transfer history is full of pending actions. Complete some transfers before recording another.');
      return ok(s, 'Recommendation rejected.', { transfers, n: s.n + 1 });
    }
    case 'complete': {
      const t = s.transfers.find(x => x.id === a.id), error = validateTransfer(s, t);
      if (error) return no(s, error);
      return ok(s, `Transfer ${t.id} completed. Inventories updated; risks, metrics and recommendations recalculated.`,
        { inv: applyTransfer(s.inv, t), transfers: s.transfers.map(x => x.id === t.id ? { ...x, status: 'completed' } : x) });
    }
    case 'order': {
      const p = a.p, med = p && MEDS.find(m => m.id === p.m);
      if (!p || !facilityIds.has(p.f) || !med || !finiteInt(p.qty) || p.qty < 1 || p.qty > 1_000_000 || p.sup !== med.sup || !finiteInt(p.lead) || p.lead !== med.lead) return no(s, 'Invalid procurement recommendation.');
      if (s.orders.some(o => o.f === p.f && o.m === p.m && o.status === 'confirmed')) return no(s, 'A confirmed order for this medicine and facility is already pending.');
      const order = { id: `PO${s.n}`, f: p.f, m: p.m, qty: p.qty, sup: med.sup, lead: med.lead, status: 'confirmed' };
      const orders = appendRecord(s.orders, order, ['confirmed']);
      if (!orders) return no(s, 'Order history is full of pending orders. Receive them before placing more.');
      return ok(s, `Order ${order.id} confirmed: ${order.qty} units from ${order.sup}.`, { orders, n: s.n + 1 });
    }
    case 'receive': {
      const o = s.orders.find(x => x.id === a.id);
      if (!o || o.status !== 'confirmed') return no(s, 'Order not receivable.');
      const inv = structuredClone(s.inv);
      inv[o.f][o.m].push({ id: `${o.m}-${o.f}-${o.id}`, qty: o.qty, exp: 365 });
      return ok(s, `${o.id} received into stock.`, { inv, orders: s.orders.map(x => x.id === o.id ? { ...x, status: 'received' } : x) });
    }
    case 'sim': {
      const sim = { ...s.sim, ...a.patch };
      if (!validSim(sim)) return no(s, 'Scenario values are outside the supported range.');
      return { ...s, sim, msg: null };
    }
    case 'loss': {
      if (!Number.isFinite(a.pct) || a.pct < 0 || a.pct > 100) return no(s, 'Invalid stock reduction.');
      const inv = structuredClone(s.inv);
      FAC.forEach(f => MEDS.forEach(m => {
        if ((s.sim.fac === 'ALL' || s.sim.fac === f.id) && (s.sim.med === 'ALL' || s.sim.med === m.id))
          inv[f.id][m.id].forEach(b => { b.qty = Math.floor(b.qty * (1 - a.pct / 100)); });
      }));
      return ok(s, `Inventory reduced by ${a.pct}% in the selected scope.`, { inv });
    }
    case 'reset': return { ...fresh(), msg: { ok: true, text: 'Simulation reset to the original simulated dataset.' } };
    default: return s;
  }
}
