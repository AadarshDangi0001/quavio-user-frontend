import { http } from '@/api/client';
import { otherTables } from '@/mocks/data/seed';
import { db, nextSeq, round2, save, sum } from '@/mocks/db';
import { checkoutPayment } from '@/utils/razorpay';

import { getGroupTab, groupPaymentIntent, payGroup } from './groupTab';
import { rupees, totalsFor } from './mappers';
import { getTableOrders } from './orders';
import { apiError, call } from './request';
import { readDine } from './session';
import { getVenue, requestService } from './venue';

/*
 * The table bill. Your own orders, their bills, the Group Tab and online payment are real:
 *   orders    → GET /public/orders/my       (a bill is generated when staff mark it served)
 *   pay       → POST /public/orders/payment/initiate → Razorpay Checkout → /complete
 *   group tab → services/groupTab.js (/public/group-tabs)
 * "Pay for another table" and Quavio Cards have no backend yet and still use the dummy data
 * in src/mocks.
 */

const METHOD_LABEL = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net Banking',
  wallet: 'Wallet',
  table: 'Pay at table',
};

function aggregate(lines) {
  const map = new Map();
  lines.forEach((l) => {
    const key = `${l.itemId || l.name}|${(l.options || []).map((o) => o.label).join(',')}`;
    const prev = map.get(key);
    if (prev) prev.qty += l.qty;
    else map.set(key, { ...l });
  });
  return [...map.values()];
}

/**
 * Your unpaid orders' totals: item total − coupons + GST at the restaurant's rate.
 * Once every order has its bill, the bills' own GST and totals are used (that's what's charged).
 */
function ownTotals(orders, gstRate = 0) {
  const subtotal = round2(sum(orders, (o) => o.subtotal));
  const off = round2(sum(orders, (o) => o.coupon?.amount || 0));
  const codes = [...new Set(orders.map((o) => o.coupon?.code).filter(Boolean))];
  const billed = orders.length > 0 && orders.every((o) => o.bill);
  const rate = billed ? orders[0].bill.gstRate : gstRate;
  const totals = totalsFor(subtotal, off ? { code: codes.join(', '), amount: off } : null, rate);
  if (billed) {
    totals.gst = round2(sum(orders, (o) => o.bill.gst));
    totals.cgst = round2(Math.floor(totals.gst * 50) / 100);
    totals.sgst = round2(totals.gst - totals.cgst);
    totals.total = round2(sum(orders, (o) => o.bill.total));
  }
  return totals;
}

/**
 * Totals of some tab orders (backend shape, see groupTab.js): item total − coupons + GST.
 * Once every order has its bill, the bills' own GST and totals are used.
 */
function tabTotals(orders, gstRate = 0) {
  const live = orders.filter((o) => o.status !== 'cancelled');
  const subtotal = rupees(sum(live, (o) => o.totalInPaise));
  const off = rupees(sum(live, (o) => o.couponDiscountInPaise || 0));
  const totals = totalsFor(subtotal, off ? { code: 'Coupons', amount: off } : null, gstRate);
  const billed = live.length > 0 && live.every((o) => o.bill);
  if (billed) {
    totals.gst = rupees(sum(live, (o) => o.bill.taxInPaise || 0));
    totals.cgst = round2(Math.floor(totals.gst * 50) / 100);
    totals.sgst = round2(totals.gst - totals.cgst);
    totals.total = rupees(sum(live, (o) => o.bill.totalInPaise));
  }
  return totals;
}

/** The Group Tab part of the bill: the whole tab, per member, and "my bill" on it. */
function groupBill(tab, venue) {
  if (!tab) return { group: null, mine: null };
  const rate = venue.gstRate || 0;
  const totals = tabTotals(tab.orders, rate);
  const mineOrders = tab.orders.filter((o) => o.you);
  const mineTotals = tabTotals(mineOrders, rate);
  const mineLines = aggregate(tab.you?.lines || []);
  return {
    group: {
      subtotal: totals.subtotal,
      totals,
      byMember: tab.allMembers
        .filter((m) => m.lines.length)
        .map((m) => ({ ...m, lines: aggregate(m.lines) })),
      lines: aggregate(tab.allMembers.flatMap((m) => m.lines)),
    },
    mine: {
      lines: mineLines,
      groupLines: mineLines,
      subtotal: mineTotals.subtotal,
      gst: mineTotals.gst,
      total: mineTotals.total,
      addedToGroup: mineOrders.length > 0,
    },
  };
}

/** Everything the Bills screen needs for the current table. */
export async function getBill() {
  const dine = readDine();
  if (!dine) return null;
  const [venue, orders, tab] = await Promise.all([
    getVenue(dine.restaurantId),
    getTableOrders(),
    getGroupTab().catch(() => null),
  ]);
  // Orders on a Group Tab are paid through the tab, not one by one.
  const live = orders.filter((o) => !o.cancelled && !o.groupTabId);
  const unpaid = live.filter((o) => !o.paid);
  const paidOrders = live.filter((o) => o.paid);
  const ownLines = aggregate(unpaid.flatMap((o) => o.lines));
  const totals = ownTotals(unpaid, venue.gstRate);
  const waiting = unpaid.filter((o) => !o.bill);

  // "Pay for another table" (dummy data).
  const added = (db.bill?.addedTables || []).map((t) => {
    const other = otherTables[t];
    return { ...other, subtotal: sum(other.items, (i) => i.price * i.qty) };
  });
  const combinedSubtotal = round2(totals.total + sum(added, (t) => t.subtotal));
  const { group, mine } = groupBill(tab, venue);

  return {
    venue,
    table: dine.table,
    at: dine.startedAt,
    method: db.bill?.method || 'counter',
    role: tab ? (tab.isHost ? 'host' : 'member') : 'solo',
    tab,
    settlement: tab?.settlement || null,
    group,
    coupon: totals.coupon?.code || null,
    card: null,
    eligibleCard: null,
    own: {
      lines: ownLines,
      orders: live,
      paidOrders,
      subtotal: totals.subtotal,
      totals,
      allPaid: live.length > 0 && unpaid.length === 0,
      /** Online payment opens once every unpaid order has its bill (i.e. has been served). */
      readyToPay: unpaid.length > 0 && waiting.length === 0,
      waitingCount: waiting.length,
    },
    mine: mine || {
      lines: ownLines,
      groupLines: [],
      subtotal: totals.subtotal,
      gst: totals.gst,
      total: totals.total,
      addedToGroup: false,
    },
    added,
    combined: { subtotal: combinedSubtotal, totals: totalsFor(combinedSubtotal) },
    hasOrders: live.length > 0 || Boolean(tab?.spent),
  };
}

/** "Pay at Counter" or "UPI / Online" (remembered on this device). */
export async function setBillMethod(method) {
  db.bill = { ...(db.bill || {}), method };
  save();
  return getBill();
}

/** Quavio Cards can't be applied to a real bill yet. */
export const toggleBillCard = () => getBill();

/** "Pay for another table": no backend yet, uses the dummy tables. */
export const addTableToBill = (table) =>
  call(() => {
    const t = String(table)
      .toUpperCase()
      .replace(/^T?-?/, 'T-')
      .replace(/^T-(\d)$/, 'T-0$1');
    if (!db.dine) throw apiError('Scan your table QR first');
    if (t === db.dine.table) throw apiError('That’s your own table');
    if (!otherTables[t]) throw apiError(`${t} has no active session at this venue`);
    if (!db.bill.addedTables.includes(t)) db.bill.addedTables.push(t);
    save();
  }).then(getBill);

export const removeTableFromBill = (table) =>
  call(() => {
    db.bill.addedTables = db.bill.addedTables.filter((t) => t !== table);
    save();
  }).then(getBill);

/* ----------------------------------------------------------------- paying */

/** Unpaid orders with a bill ready to pay (all of them, or one). */
async function payableOrders(orderId) {
  const orders = (await getTableOrders()).filter((o) => !o.cancelled && !o.paid && !o.groupTabId);
  const picked = orderId ? orders.filter((o) => o.id === orderId) : orders;
  if (!picked.length)
    throw apiError(orderId ? 'This order is already paid' : 'There’s nothing left to pay');
  if (picked.some((o) => !o.bill))
    throw apiError(
      'Your bill is generated once your food is served. You can pay online after that, or pay at the counter.',
      409,
      'bill_not_ready',
    );
  return picked;
}

function intentFromOrders(orders, { venue, table }) {
  const totals = ownTotals(orders, venue.gstRate);
  return {
    title: venue.name,
    venue,
    table,
    amount: totals.total,
    totals,
    saving: totals.coupon?.amount || 0,
    count: sum(orders, (o) => o.count),
    orderIds: orders.map((o) => o.id),
  };
}

/**
 * What a payment is for. `target` is one of:
 *   { type: 'order', orderId } · { type: 'bill' } · { type: 'combined' }
 *   { type: 'group' } · { type: 'remaining' } · { type: 'share' }   (Group Tab)
 */
export async function getPaymentIntent(target) {
  if (GROUP_TARGETS.includes(target.type)) return groupPaymentIntent(target);
  const dine = readDine();
  if (!dine) throw apiError('No active table session');
  const venue = await getVenue(dine.restaurantId);
  const orders = await payableOrders(target.type === 'order' ? target.orderId : null);
  const intent = { target, ...intentFromOrders(orders, { venue, table: dine.table }) };
  if (target.type === 'combined') {
    const added = (db.bill?.addedTables || []).map((t) => {
      const other = otherTables[t];
      return { ...other, subtotal: sum(other.items, (i) => i.price * i.qty) };
    });
    const extra = round2(sum(added, (t) => t.subtotal));
    intent.amount = round2(intent.amount + extra);
    intent.totals = totalsFor(round2(intent.totals.total + extra));
    intent.tables = [dine.table, ...added.map((t) => t.table)];
  }
  return intent;
}

const GROUP_TARGETS = ['group', 'remaining', 'share'];

/** Pay one order's bill online: backend creates the Razorpay order, Checkout takes the money. */
async function payOrderOnline(orderId, method) {
  const init = await http.post('/public/orders/payment/initiate', { orderId });
  const proof = await checkoutPayment(init, method);
  const res = await http.post('/public/orders/payment/complete', proof);
  return res?.bill || null;
}

function notifyPaid(amount, label) {
  db.notifications.unshift({
    id: `n${nextSeq()}`,
    kind: 'payment',
    title: 'Payment Successful',
    body: `An amount of ₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} was paid successfully via ${label}. Your digital receipt has been generated.`,
    at: new Date().toISOString(),
    read: false,
  });
  save();
}

/**
 * Pay. `method` is 'upi' | 'card' | 'netbanking' | 'wallet' (Razorpay Checkout opens on it),
 * or 'table' for a Group Tab share collected by staff. Rejects with { cancelled: true } when
 * the guest closes Checkout.
 */
export async function pay(target, method) {
  if (!method) throw apiError('Choose a payment method');
  const label = METHOD_LABEL[method] || 'UPI';
  if (GROUP_TARGETS.includes(target.type)) {
    const res = await payGroup(target, method, label);
    if (!res.requested) notifyPaid(res.amount, label);
    return res;
  }

  const intent = await getPaymentIntent(target);
  let lastBill = null;
  for (const orderId of intent.orderIds) {
    lastBill = (await payOrderOnline(orderId, method)) || lastBill;
  }
  if (target.type === 'combined') {
    db.bill.addedTables = [];
    save();
  }
  notifyPaid(intent.amount, label);
  return {
    receiptId: lastBill?.billNumber || String(lastBill?._id || ''),
    amount: intent.amount,
    method: label,
    at: new Date().toISOString(),
    tables: intent.tables,
    saving: intent.saving,
  };
}

/** Ask staff to come and collect payment (Pay at Counter): sent as a Call Waiter request. */
export async function requestCounterPayment() {
  const dine = readDine();
  const bill = await getBill();
  const amount = bill?.own?.totals?.total;
  await requestService({
    type: 'waiter',
    note: `Requesting the bill — paying at counter${amount ? ` (₹${amount.toLocaleString('en-IN')})` : ''}`,
  });
  db.bill = { ...(db.bill || {}), counterRequestedAt: new Date().toISOString() };
  save();
  return { requested: true, table: dine?.table };
}

export async function getPayment(id) {
  const { bill } = await http.get(`/public/bills/${encodeURIComponent(id)}`);
  return { id, amount: (bill.totalInPaise || 0) / 100, at: bill.paidAt, status: bill.status };
}
