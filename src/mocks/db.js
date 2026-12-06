import { items, sections } from './data/menu';
import {
  friendOrders,
  friends,
  seedAddresses,
  seedCards,
  seedFavourites,
  seedHistory,
  seedNotifications,
  seedPaymentMethods,
  seedSavings,
  seedUser,
  seedUsuals,
} from './data/seed';

/**
 * In-memory "backend" used while VITE_USE_MOCKS=true.
 * State is kept in localStorage so a refresh doesn't lose the cart or the group tab.
 * Nothing here is imported by pages — only services/* talk to the DB.
 */
const KEY = 'quavio.guest.mockdb.v1';

function fresh() {
  return {
    auth: { token: null, guest: false, onboarded: false, pendingPhone: null },
    user: seedUser(),
    dine: null,
    cart: { lines: [], coupon: null, cardId: null },
    orders: [],
    bill: { addedTables: [], method: 'counter', settledAt: null },
    groupTab: null,
    cards: seedCards(),
    savings: seedSavings(),
    notifications: seedNotifications(),
    addresses: seedAddresses(),
    paymentMethods: seedPaymentMethods(),
    history: seedHistory(),
    usuals: seedUsuals(),
    favourites: seedFavourites(),
    serviceRequests: [],
    demo: { removedFromTab: false },
    seq: 1046,
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch {
    /* corrupted or blocked storage — start fresh */
  }
  return fresh();
}

export const db = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage full or blocked — state stays in memory */
  }
}

/** Wipe everything back to the seed (used by the demo screen index). */
export function resetDb(patch = {}) {
  const next = { ...fresh(), ...patch };
  Object.keys(db).forEach((k) => delete db[k]);
  Object.assign(db, next);
  save();
}

export const nextSeq = () => ++db.seq;
export const itemById = (id) => items.find((i) => i.id === id);
export const sectionById = (id) => sections.find((s) => s.id === id);
export const round2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ money */

// Bills have no tax on the backend, so the dummy features don't add any either.
export const GST_RATE = 0;

export function couponValue(code, subtotal) {
  if (code === 'WELCOME10') return Math.min(round2(subtotal * 0.1), 200);
  return 0;
}

export function cardValue(cardId, subtotal) {
  const card = db.cards.find((c) => c.id === cardId);
  if (!card || card.status !== 'available') return 0;
  if (card.minSpend && subtotal < card.minSpend) return 0;
  return card.value;
}

/** Subtotal → discounts → GST split into CGST/SGST → grand total. */
export function totals(subtotal, { coupon, cardId } = {}) {
  const couponOff = coupon ? couponValue(coupon, subtotal) : 0;
  const cardOff = cardId ? cardValue(cardId, subtotal) : 0;
  const taxable = Math.max(0, subtotal - couponOff - cardOff);
  const cgst = round2(taxable * (GST_RATE / 2));
  const sgst = cgst;
  return {
    subtotal,
    coupon: coupon ? { code: coupon, amount: couponOff } : null,
    card: cardId && cardOff ? { id: cardId, amount: cardOff } : null,
    cgst,
    sgst,
    gst: round2(cgst + sgst),
    total: round2(taxable + cgst + sgst),
  };
}

export const lineTotal = (l) => l.unitPrice * l.qty;
export const sum = (arr, fn) => arr.reduce((a, x) => a + fn(x), 0);

/* ------------------------------------------------------------- group tab */

const SECOND = 1000;

/**
 * Friends "join" a tab you host a few seconds after you create it, then each places an order.
 * Calling tick() on every read makes the demo feel live without timers.
 */
export function tick() {
  const tab = db.groupTab;
  if (!tab || tab.role !== 'host' || tab.status !== 'open' || !tab.demoFriends) return;
  const start = new Date(tab.createdAt).getTime();
  const now = Date.now();
  let changed = false;
  friends.forEach((f, i) => {
    const joinAt = start + (6 + i * 5) * SECOND;
    if (now >= joinAt && !tab.members.some((m) => m.id === f.id)) {
      tab.members.push({ ...f, role: 'member', joinedAt: new Date(joinAt).toISOString() });
      changed = true;
    }
    const orderAt = joinAt + 3 * SECOND;
    const member = tab.members.find((m) => m.id === f.id);
    if (
      member &&
      !member.removed &&
      now >= orderAt &&
      !db.orders.some((o) => o.memberId === f.id && o.groupTabId === tab.id)
    ) {
      db.orders.push({
        id: `ord_${nextSeq()}`,
        number: db.seq,
        venueId: tab.venueId,
        table: tab.table,
        placedAt: new Date(orderAt).toISOString(),
        payMode: 'group',
        paid: false,
        groupTabId: tab.id,
        memberId: f.id,
        lines: friendOrders[f.id].map((l, j) => ({
          id: `l_${f.id}_${j}`,
          ...l,
          unitPrice: l.price,
          options: [],
        })),
      });
      changed = true;
    }
  });
  if (changed) save();
}

/** Tick split payments: one friend pays every few seconds after the host asks. */
export function tickSettlement() {
  const tab = db.groupTab;
  const st = tab?.settlement;
  if (!st || st.mode === 'together' || tab.status === 'settled') return;
  const since = new Date(st.requestedAt).getTime();
  let n = 0;
  st.shares.forEach((s) => {
    if (s.you || s.status === 'paid') return;
    n += 1;
    if (Date.now() >= since + (4 + n * 5) * SECOND) {
      s.status = 'paid';
      s.method = n % 2 ? 'Card' : 'UPI';
      s.paidAt = new Date(since + (4 + n * 5) * SECOND).toISOString();
    } else if (s.status === 'unpaid') {
      s.status = 'link-sent';
    }
  });
  save();
}
