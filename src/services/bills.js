import { otherTables } from '@/mocks/data/seed';
import { db, lineTotal, nextSeq, round2, save, sum, totals } from '@/mocks/db';
import { billView, currentTab, ME, myOrders } from '@/mocks/dine';

import { apiError, call } from './request';

export const getBill = () => call(() => billView(), { url: '/dine/bill' });

/** "Pay at Counter" or "UPI / Online" on the bill (sticky choice). */
export const setBillMethod = (method) =>
  call(
    () => {
      db.bill.method = method;
      save();
      return billView();
    },
    { method: 'patch', url: '/dine/bill', data: { method } },
  );

export const toggleBillCard = (cardId) =>
  call(
    () => {
      db.bill.cardId = db.bill.cardId === cardId ? null : cardId;
      save();
      return billView();
    },
    { method: 'post', url: '/dine/bill/card', data: { cardId } },
  );

/** "Pay for another table" (14). Only active, unsettled tables at this venue can be added. */
export const addTableToBill = (table) =>
  call(
    () => {
      const t = String(table)
        .toUpperCase()
        .replace(/^T?-?/, 'T-')
        .replace(/^T-(\d)$/, 'T-0$1');
      if (!db.dine) throw apiError('Scan your table QR first');
      if (t === db.dine.table) throw apiError('That’s your own table');
      if (!otherTables[t]) throw apiError(`${t} has no active session at this venue`);
      if (!db.bill.addedTables.includes(t)) db.bill.addedTables.push(t);
      save();
      return billView();
    },
    { method: 'post', url: '/dine/bill/tables', data: { table } },
  );

export const removeTableFromBill = (table) =>
  call(
    () => {
      db.bill.addedTables = db.bill.addedTables.filter((t) => t !== table);
      save();
      return billView();
    },
    { method: 'delete', url: `/dine/bill/tables/${table}` },
  );

/**
 * What a payment is for. `target` is one of:
 *   { type: 'order', orderId } · { type: 'bill' } · { type: 'combined' }
 *   { type: 'group' } (host pays the whole tab) · { type: 'remaining' } · { type: 'share' } (my split share)
 */
function intentFor(target) {
  const bill = billView();
  if (!bill) throw apiError('No active table session');
  const base = { target, venue: bill.venue, table: bill.table };
  switch (target.type) {
    case 'order': {
      const o = db.orders.find((x) => x.id === target.orderId);
      if (!o) throw apiError('Order not found', 404);
      const t = totals(sum(o.lines, lineTotal), { coupon: o.coupon, cardId: o.cardId });
      return {
        ...base,
        title: bill.venue.name,
        amount: t.total,
        totals: t,
        saving: (t.coupon?.amount || 0) + (t.card?.amount || 0),
        count: sum(o.lines, (l) => l.qty),
      };
    }
    case 'combined':
      return {
        ...base,
        title: bill.venue.name,
        amount: bill.combined.totals.total,
        totals: bill.combined.totals,
        tables: [bill.table, ...bill.added.map((t) => t.table)],
        saving:
          (bill.combined.totals.coupon?.amount || 0) + (bill.combined.totals.card?.amount || 0),
      };
    case 'group': {
      const t = bill.group.totals;
      return {
        ...base,
        title: `Paying for ${bill.tab.name}`,
        amount: t.total,
        totals: t,
        members: bill.tab.members.length,
        items: bill.tab.items,
        saving: t.card?.amount || 0,
        card: bill.card,
      };
    }
    case 'remaining': {
      const s = bill.settlement;
      const left = s.shares.filter((x) => x.status !== 'paid');
      return {
        ...base,
        title: `Paying for ${bill.tab.name}`,
        amount: round2(sum(left, (x) => x.amount)),
        totals: bill.group.totals,
        saving: 0,
        note: `${left.length} remaining share${left.length === 1 ? '' : 's'}`,
      };
    }
    case 'share': {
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
    default: {
      const t = bill.own.totals;
      return {
        ...base,
        title: bill.venue.name,
        amount: t.total,
        totals: t,
        saving: (t.coupon?.amount || 0) + (t.card?.amount || 0),
      };
    }
  }
}

export const getPaymentIntent = (target) =>
  call(() => intentFor(target), { method: 'post', url: '/payments/intent', data: target });

function receiptFrom({ lines, totalsObj, method, tables }) {
  const r = {
    id: `QV-2026-${nextSeq()}`,
    venue: db.dine ? 'Skygarden' : 'Skygarden',
    table: db.dine?.table,
    tables,
    at: new Date().toISOString(),
    paidVia: method,
    status: 'paid',
    items: lines.map((l) => ({
      itemId: l.itemId,
      name: l.name,
      qty: l.qty,
      price: l.unitPrice ?? l.price,
    })),
    subtotal: totalsObj.subtotal,
    discount: totalsObj.coupon
      ? { code: totalsObj.coupon.code, amount: totalsObj.coupon.amount }
      : null,
    card: totalsObj.card ? { amount: totalsObj.card.amount } : null,
    taxes: totalsObj.gst,
    total: totalsObj.total,
  };
  db.history.unshift(r);
  return r;
}

function useCard(totalsObj) {
  if (!totalsObj.card) return;
  const c = db.cards.find((x) => x.id === totalsObj.card.id);
  if (c) c.status = 'redeemed';
  db.savings.total += totalsObj.card.amount;
  db.savings.cardsUsed += 1;
  db.savings.thisMonth += totalsObj.card.amount;
  db.savings.history.unshift({
    id: `s${nextSeq()}`,
    venue: 'Skygarden',
    initials: 'SG',
    tone: 'teal',
    card: `${c?.label || 'Quavio Card'} · ₹${totalsObj.card.amount} off`,
    amount: totalsObj.card.amount,
    date: new Date().toISOString().slice(0, 10),
  });
  db.bill.cardId = null;
}

/** Pay. `method` is 'upi' | 'card' | 'netbanking' | 'wallet' | 'table' | a saved method id. */
export const pay = (target, method) =>
  call(
    () => {
      if (!method) throw apiError('Choose a payment method');
      const intent = intentFor(target);
      const label =
        {
          upi: 'UPI',
          card: 'Card',
          netbanking: 'Net Banking',
          wallet: 'Wallet',
          table: 'Pay at table',
        }[method] || 'UPI';
      const bill = billView();
      let receipt;
      if (target.type === 'order') {
        const o = db.orders.find((x) => x.id === target.orderId);
        o.paid = true;
        o.paidVia = label;
        receipt = receiptFrom({ lines: o.lines, totalsObj: intent.totals, method: label });
        useCard(intent.totals);
      } else if (target.type === 'bill' || target.type === 'combined') {
        myOrders()
          .filter((o) => o.payMode !== 'group' && !o.paid)
          .forEach((o) => {
            o.paid = true;
            o.paidVia = label;
          });
        const lines =
          target.type === 'combined'
            ? [...bill.own.lines, ...bill.added.flatMap((t) => t.items)]
            : bill.own.lines;
        receipt = receiptFrom({
          lines,
          totalsObj: intent.totals,
          method: label,
          tables: intent.tables,
        });
        if (target.type === 'combined') db.bill.addedTables = [];
        useCard(intent.totals);
        db.bill.coupon = null;
        db.bill.settledAt = new Date().toISOString();
      } else {
        const tab = currentTab();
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
                paidAt: new Date().toISOString(),
              },
            ],
            requestedAt: new Date().toISOString(),
          };
        } else if (target.type === 'remaining') {
          tab.settlement.shares.forEach((s) => {
            if (s.status !== 'paid')
              Object.assign(s, {
                status: 'paid',
                method: label,
                paidAt: new Date().toISOString(),
                paidByHost: !s.you,
              });
          });
        } else if (target.type === 'share') {
          Object.assign(
            tab.settlement.shares.find((s) => s.you),
            { status: 'paid', method: label, paidAt: new Date().toISOString() },
          );
        }
        const allPaid = tab.settlement.shares.every((s) => s.status === 'paid');
        if (allPaid || target.type === 'group') {
          tab.status = 'settled';
          tab.settledAt = new Date().toISOString();
          tab.paidVia = label;
          db.orders.filter((o) => o.groupTabId === tab.id).forEach((o) => (o.paid = true));
          if (tab.role === 'host') {
            receipt = receiptFrom({
              lines: bill.group.lines,
              totalsObj: bill.group.totals,
              method: label,
            });
            useCard(bill.group.totals);
          }
        }
        if (!receipt)
          receipt = {
            id: `QV-2026-${nextSeq()}`,
            total: intent.amount,
            paidVia: label,
            at: new Date().toISOString(),
            items: [],
          };
      }
      db.notifications.unshift({
        id: `n${nextSeq()}`,
        kind: 'payment',
        title: 'Payment Successful',
        body: `An amount of ₹${intent.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} was paid successfully via ${label}. Your digital receipt has been generated.`,
        at: new Date().toISOString(),
        read: false,
      });
      db.payments = [
        ...(db.payments || []),
        {
          id: receipt.id,
          target,
          amount: intent.amount,
          method: label,
          at: receipt.at,
          tables: intent.tables,
        },
      ];
      save();
      return {
        receiptId: receipt.id,
        amount: intent.amount,
        method: label,
        at: receipt.at,
        tables: intent.tables,
        saving: intent.saving,
      };
    },
    { method: 'post', url: '/payments', data: { target, method } },
  );

/** Ask staff to bring the card machine / collect cash (Pay at Counter). */
export const requestCounterPayment = () =>
  call(
    () => {
      db.bill.counterRequestedAt = new Date().toISOString();
      save();
      return { requested: true, table: db.dine?.table };
    },
    { method: 'post', url: '/dine/bill/counter' },
  );

export const getPayment = (id) =>
  call(
    () => {
      const p = (db.payments || []).find((x) => x.id === id);
      if (!p) throw apiError('Payment not found', 404);
      return p;
    },
    { url: `/payments/${id}` },
  );
