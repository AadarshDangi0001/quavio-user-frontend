import { http } from '@/api/client';
import { otherTables } from '@/mocks/data/seed';
import { db, nextSeq, round2, save, sum } from '@/mocks/db';
import { billView as mockBillView, currentTab, ME } from '@/mocks/dine';

import { totalsFor } from './mappers';
import { getTableOrders } from './orders';
import { apiError, call } from './request';
import { readDine } from './session';
import { getVenue, requestService } from './venue';

/*
 * The table bill. Your own orders, their bills and online payment are real:
 *   orders  → GET /public/orders/my       (a bill is generated when staff mark it served)
 *   pay     → POST /public/orders/payment/initiate + /complete (mock gateway on the backend)
 * Group Tab, "pay for another table" and Quavio Cards have no backend yet and still use the
 * dummy data in src/mocks.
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

/** Everything the Bills screen needs for the current table. */
export async function getBill() {
  const dine = readDine();
  if (!dine) return null;
  const [venue, orders] = await Promise.all([getVenue(dine.restaurantId), getTableOrders()]);
  const live = orders.filter((o) => !o.cancelled);
  const unpaid = live.filter((o) => !o.paid);
  const paidOrders = live.filter((o) => o.paid);
  const ownLines = aggregate(unpaid.flatMap((o) => o.lines));
  const totals = ownTotals(unpaid, venue.gstRate);
  const waiting = unpaid.filter((o) => !o.bill);

  // Group Tab and other tables (dummy data).
  const mock = mockBillView() || {};
  const added = mock.added || [];
  const combinedSubtotal = round2(totals.total + sum(added, (t) => t.subtotal));
  const groupLines = mock.mine?.groupLines || [];
  const mineLines = aggregate(groupLines.concat(ownLines));
  const mineSubtotal = round2(sum(mineLines, (l) => l.unitPrice * l.qty));

  return {
    ...mock,
    venue,
    table: dine.table,
    at: dine.startedAt,
    method: db.bill?.method || 'counter',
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
    mine: {
      lines: mineLines,
      groupLines,
      subtotal: mineSubtotal,
      gst: 0,
      total: mineSubtotal,
      addedToGroup: groupLines.length > 0,
    },
    added,
    combined: { subtotal: combinedSubtotal, totals: totalsFor(combinedSubtotal) },
    hasOrders: live.length > 0 || Boolean(mock.tab?.spent),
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
  const orders = (await getTableOrders()).filter((o) => !o.cancelled && !o.paid);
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

/** Group Tab payments (dummy data): what the old mock intent returned. */
function mockIntent(target) {
  const bill = mockBillView();
  if (!bill) throw apiError('No active table session');
  const base = { target, venue: bill.venue, table: bill.table };
  if (target.type === 'group') {
    const t = bill.group.totals;
    return {
      ...base,
      title: `Paying for ${bill.tab.name}`,
      amount: t.total,
      totals: t,
      members: bill.tab.members.length,
      items: bill.tab.items,
      saving: 0,
    };
  }
  if (target.type === 'remaining') {
    const left = bill.settlement.shares.filter((x) => x.status !== 'paid');
    return {
      ...base,
      title: `Paying for ${bill.tab.name}`,
      amount: round2(sum(left, (x) => x.amount)),
      totals: bill.group.totals,
      saving: 0,
      note: `${left.length} remaining share${left.length === 1 ? '' : 's'}`,
    };
  }
  const s = bill.settlement?.shares.find((x) => x.you);
  if (!s) throw apiError('There is no share to pay');
  return {
    ...base,
    title: `Your share · ${bill.tab.name}`,
    amount: s.amount,
    totals: bill.group.totals,
    saving: 0,
  };
}

/**
 * What a payment is for. `target` is one of:
 *   { type: 'order', orderId } · { type: 'bill' } · { type: 'combined' }
 *   { type: 'group' } · { type: 'remaining' } · { type: 'share' }   (Group Tab, dummy data)
 */
export async function getPaymentIntent(target) {
  if (['group', 'remaining', 'share'].includes(target.type)) return call(() => mockIntent(target));
  const dine = readDine();
  if (!dine) throw apiError('No active table session');
  const venue = await getVenue(dine.restaurantId);
  const orders = await payableOrders(target.type === 'order' ? target.orderId : null);
  const intent = { target, ...intentFromOrders(orders, { venue, table: dine.table }) };
  if (target.type === 'combined') {
    const added = mockBillView()?.added || [];
    const extra = round2(sum(added, (t) => t.subtotal));
    intent.amount = round2(intent.amount + extra);
    intent.totals = totalsFor(round2(intent.totals.total + extra));
    intent.tables = [dine.table, ...added.map((t) => t.table)];
  }
  return intent;
}

/** Pay one order's bill online through the backend (mock gateway). */
async function payOrderOnline(orderId, method) {
  const { paymentId } = await http.post('/public/orders/payment/initiate', { orderId });
  const transactionId = `QV-${method.toUpperCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const res = await http.post('/public/orders/payment/complete', {
    paymentId: String(paymentId),
    transactionId,
  });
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

/** Group Tab settlement payments (dummy data). */
function mockGroupPay(target, label) {
  const intent = mockIntent(target);
  const tab = currentTab();
  const now = new Date().toISOString();
  if (target.type === 'group') {
    tab.settlement = {
      mode: 'together',
      total: intent.amount,
      shares: [
        {
          memberId: ME,
          you: true,
          name: 'You',
          amount: intent.amount,
          status: 'paid',
          method: label,
          paidAt: now,
        },
      ],
      requestedAt: now,
    };
  } else if (target.type === 'remaining') {
    tab.settlement.shares.forEach((s) => {
      if (s.status !== 'paid')
        Object.assign(s, { status: 'paid', method: label, paidAt: now, paidByHost: !s.you });
    });
  } else {
    Object.assign(
      tab.settlement.shares.find((s) => s.you),
      { status: 'paid', method: label, paidAt: now },
    );
  }
  if (target.type === 'group' || tab.settlement.shares.every((s) => s.status === 'paid')) {
    tab.status = 'settled';
    tab.settledAt = now;
    tab.paidVia = label;
    db.orders.filter((o) => o.groupTabId === tab.id).forEach((o) => (o.paid = true));
  }
  save();
  return { receiptId: `QV-${nextSeq()}`, amount: intent.amount, method: label, at: now, saving: 0 };
}

/** Pay. `method` is 'upi' | 'card' | 'netbanking' | 'wallet'. */
export async function pay(target, method) {
  if (!method) throw apiError('Choose a payment method');
  const label = METHOD_LABEL[method] || 'UPI';
  if (['group', 'remaining', 'share'].includes(target.type))
    return call(() => mockGroupPay(target, label));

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
