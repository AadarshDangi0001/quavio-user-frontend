import { http } from '@/api/client';
import { checkoutPayment } from '@/utils/razorpay';

import { rupees, toLine } from './mappers';
import { itemsById } from './menu';
import { apiError } from './request';
import { readDine, tableLabel, writeDine } from './session';
import { requestService } from './venue';

/*
 * Group Tab — real backend (/api/v1/public/group-tabs). Friends at one table share a running
 * bill: everyone orders on their own phone (every order at the tab's table goes on the tab),
 * and the host settles at the end:
 *   together   → the host pays the whole tab
 *   individual → each pays for what they ordered
 *   equal      → everyone pays the same
 *   custom     → the host types each person's amount
 * Shares are paid online (Razorpay) or at the table (staff collect them). The host can cover
 * whatever friends leave unpaid. Money from the API is in paise; the screens use rupees.
 *
 * The view returned here keeps the shape the Group Tab screens were built against.
 */

const BASE = '/public/group-tabs';
const LAST_KEY = 'quavio.guest.lastTab.v1';
const TONES = ['teal', 'orange', 'gold', 'blue', 'mint'];

/* ------------------------------------------------------------ last tab (for receipts) */

const readLast = () => {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY)) || null;
  } catch {
    return null;
  }
};
const writeLast = (v) =>
  v ? localStorage.setItem(LAST_KEY, JSON.stringify(v)) : localStorage.removeItem(LAST_KEY);

/* ------------------------------------------------------------------- mapping */

const STATUS = { open: 'open', settling: 'closed', settled: 'settled', cancelled: 'cancelled' };

/** Backend tab → the shape the screens use (rupees, `id`s, members with their lines). */
export function toTabView(api, menu = {}) {
  if (!api) return null;
  const toneOf = new Map();
  let t = 0;
  for (const m of api.members) toneOf.set(m.userId, m.you ? 'brand' : TONES[t++ % TONES.length]);

  const linesBy = new Map();
  const lastBy = new Map();
  for (const o of api.orders.filter((x) => x.status !== 'cancelled')) {
    const lines = o.items.map((it, i) => ({
      ...toLine(it, i, menu),
      id: `${o.orderId}-${i}`,
      placedAt: o.createdAt,
    }));
    linesBy.set(o.userId, [...(linesBy.get(o.userId) || []), ...lines]);
    lastBy.set(o.userId, o.createdAt);
  }

  const members = api.members.map((m) => {
    const lines = linesBy.get(m.userId) || [];
    return {
      id: m.userId,
      name: m.you ? m.name || 'You' : m.name,
      you: m.you,
      role: m.isHost ? 'host' : 'member',
      tone: toneOf.get(m.userId),
      joinedAt: m.joinedAt,
      removed: Boolean(m.removedAt),
      lines,
      items: lines.reduce((a, l) => a + l.qty, 0),
      spent: rupees(m.spentInPaise),
      lastAt: lastBy.get(m.userId) || null,
    };
  });
  const active = members.filter((m) => !m.removed);
  const host = members.find((m) => m.role === 'host');
  const spent = rupees(api.totals.spentInPaise);
  const limit = api.limitInPaise == null ? null : rupees(api.limitInPaise);

  const settlement = api.settlement
    ? {
        mode: api.settlement.mode,
        total: rupees(api.settlement.totalInPaise),
        requestedAt: api.settlement.requestedAt,
        paid: rupees(api.settlement.paidInPaise),
        remaining: rupees(api.settlement.remainingInPaise),
        shares: api.settlement.shares.map((s) => ({
          id: s.shareId,
          memberId: s.userId,
          name: s.you ? 'You' : s.name,
          you: s.you,
          tone: toneOf.get(s.userId),
          amount: rupees(s.amountInPaise),
          status: s.status,
          method: METHOD_LABEL[s.method] || s.method,
          paidAt: s.paidAt,
        })),
      }
    : null;
  const paidMethods = [
    ...new Set((settlement?.shares || []).filter((s) => s.status === 'paid').map((s) => s.method)),
  ];

  return {
    id: api.id,
    name: api.name,
    code: api.joinCode,
    status: STATUS[api.status] || api.status,
    backendStatus: api.status,
    restaurantId: api.restaurant.id,
    venue: { name: api.restaurant.name },
    tableId: api.table.id,
    table: api.table.tableNumber != null ? tableLabel(api.table.tableNumber) : '',
    isHost: Boolean(api.you?.isHost),
    isMember: Boolean(api.you?.isMember),
    hostName: host?.you ? 'You' : host?.name || 'Host',
    members: active,
    removed: members.filter((m) => m.removed),
    allMembers: members,
    you: members.find((m) => m.you) || null,
    orders: api.orders,
    spent,
    billed: rupees(api.totals.billedInPaise),
    waitingOrders: api.totals.waitingOrders,
    items: members.reduce((a, m) => a + m.items, 0),
    limit,
    remaining: limit == null ? null : Math.max(0, limit - spent),
    percent: limit ? Math.min(1, spent / limit) : 0,
    nearLimit: api.alertAt80 !== false && limit ? spent / limit >= 0.8 : false,
    blockOverLimit: api.blockOverLimit !== false,
    settlement,
    myShares: (settlement?.shares || []).filter((s) => s.you && s.status === 'unpaid'),
    createdAt: api.createdAt,
    settledAt: api.settledAt,
    paidVia: paidMethods.join(' + ') || null,
  };
}

const view = async (api) => {
  if (api) writeLast({ id: api.id, name: api.name });
  return toTabView(api, await itemsById().catch(() => ({})));
};

const loggedOut = (err) => err.status === 401 || err.status === 403;

/* -------------------------------------------------------------------- reads */

/**
 * Your Group Tab: the live one, or the one you were on if it was settled in the last few
 * hours (so the receipt and "settled" screens still work). null when there's none.
 */
export async function getGroupTab() {
  let live;
  try {
    ({ groupTab: live } = await http.get(`${BASE}/current`));
  } catch (err) {
    if (loggedOut(err)) return null;
    throw err;
  }
  if (live) return view(live);

  const last = readLast();
  if (!last?.id) return null;
  try {
    const { groupTab } = await http.get(`${BASE}/${last.id}`);
    const recent =
      groupTab.status === 'settled' &&
      Date.now() - new Date(groupTab.settledAt).getTime() < 6 * 60 * 60 * 1000;
    if (recent && groupTab.you?.isMember) return view(groupTab);
  } catch {
    /* gone or not ours any more */
  }
  return null;
}

/**
 * The whole tab as one bill: every order, its totals, and who paid how much and how.
 * Totals add up the served orders' bills, the same figures the restaurant sees.
 */
export async function getTabBill(tabId) {
  const { groupTab } = await http.get(`${BASE}/${encodeURIComponent(tabId)}`);
  const tab = toTabView(groupTab, await itemsById().catch(() => ({})));
  const orders = groupTab.orders.filter((o) => o.status !== 'cancelled');
  const bills = orders.map((o) => o.bill).filter((b) => b && b.status !== 'cancelled');
  const total = (key) => rupees(bills.reduce((a, b) => a + (b[key] || 0), 0));
  const lead = [...bills].sort((a, b) => new Date(a.generatedAt) - new Date(b.generatedAt))[0];

  // Oldest bill first, as on the restaurant's side; orders not served yet come last.
  const billedAt = (o) => (o.bill ? new Date(o.bill.generatedAt).getTime() : Infinity);
  const nameOf = new Map(tab.allMembers.map((m) => [m.id, m]));

  return {
    name: tab.name,
    venueName: tab.venue.name,
    table: tab.table,
    status: tab.backendStatus,
    at: tab.settledAt || tab.createdAt,
    billNumber: lead?.billNumber || null,
    orders: [...orders]
      .sort((a, b) => billedAt(a) - billedAt(b))
      .map((o) => ({
        id: o.orderId,
        number: o.orderNumber,
        by: o.memberName,
        you: o.you,
        served: Boolean(o.bill),
        // The same lines the tab view built for this order, in the same sequence.
        lines: (nameOf.get(o.userId)?.lines || []).filter((l) => l.id.startsWith(`${o.orderId}-`)),
        couponCode: o.couponCode,
        discount: rupees(o.bill?.discountInPaise ?? o.couponDiscountInPaise ?? 0),
      })),
    totals: {
      subtotal: total('subtotalInPaise'),
      gstRate: bills[0]?.gstRate || 0,
      cgst: total('cgstInPaise'),
      sgst: total('sgstInPaise'),
      total: total('totalInPaise'),
    },
    mode: tab.settlement?.mode || null,
    shares: tab.settlement?.shares || [],
    paidByMethod: paidByMethod(tab.settlement?.shares || []),
    stillToPay: Math.max(0, total('totalInPaise') - (tab.settlement?.paid || 0)),
  };
}

/** How much came in by each method, e.g. [{ method: 'Cash', amount: 250 }]. */
function paidByMethod(shares) {
  const by = new Map();
  for (const s of shares.filter((x) => x.status === 'paid'))
    by.set(s.method, (by.get(s.method) || 0) + s.amount);
  return [...by].map(([method, amount]) => ({ method, amount }));
}

/** Was I removed from the tab I was on? Shown once on the menu (GT-13). */
export async function consumeRemovedNotice() {
  const last = readLast();
  if (!last?.id) return { removed: false };
  try {
    const { groupTab } = await http.get(`${BASE}/${last.id}`);
    if (groupTab.status !== 'cancelled' && groupTab.you && !groupTab.you.isMember) {
      writeLast(null);
      return {
        removed: groupTab.status === 'open' || groupTab.status === 'settling',
        tabName: groupTab.name,
      };
    }
    if (groupTab.status === 'cancelled') writeLast(null);
  } catch {
    /* ignore */
  }
  return { removed: false };
}

const conflict = (code, message) => Object.assign(apiError(message, 409), { code });

/** Throws a coded error if starting/joining isn't possible right now (GT-02 / GT-10). */
export async function canStartGroupTab() {
  if (!readDine()) throw apiError('Scan your table QR first');
  let live;
  try {
    ({ groupTab: live } = await http.get(`${BASE}/current`));
  } catch (err) {
    if (loggedOut(err)) throw conflict('auth_required', 'Sign in to start a Group Tab');
    throw err;
  }
  if (live) {
    if (live.you?.isHost) throw conflict('has_open_tab', 'You already have an open Group Tab');
    throw conflict('on_other_tab', 'You are already on another Group Tab');
  }
  return { ok: true };
}

/* -------------------------------------------------------------- start / join */

export async function startGroupTab({ name, limit }) {
  const dine = readDine();
  if (!dine) throw apiError('Scan your table QR first');
  try {
    const { groupTab } = await http.post(BASE, {
      tableId: dine.tableId,
      name: String(name || '').trim(),
      ...(limit != null ? { limitInPaise: Math.round(limit * 100) } : {}),
    });
    return view(groupTab);
  } catch (err) {
    if (err.status === 401) throw conflict('auth_required', 'Sign in to start a Group Tab');
    throw err;
  }
}

/** Find a tab by its 6-digit join code (GT-10 preview). Works before sign-in. */
export async function lookupGroupTab(code) {
  if (!/^\d{6}$/.test(code)) throw apiError('Enter the 6-digit code');
  const { groupTab: t } = await http.get(`${BASE}/code/${code}`);
  const dine = readDine();
  return {
    code,
    id: t.id,
    name: t.name,
    hostName: t.hostName,
    table: t.table.tableNumber != null ? tableLabel(t.table.tableNumber) : '',
    joined: t.memberCount,
    restaurantId: t.restaurant.id,
    restaurantName: t.restaurant.name,
    otherVenue: Boolean(dine && dine.restaurantId !== t.restaurant.id),
  };
}

/**
 * Join with the code. If the tab is at another table of the same restaurant, your table
 * switches to it, since everyone on a tab orders from its table.
 */
export async function joinGroupTab(code) {
  const preview = await lookupGroupTab(code);
  if (preview.otherVenue)
    throw apiError(
      `This Group Tab is at ${preview.restaurantName}. Scan a table there to join it.`,
    );
  try {
    const { groupTab } = await http.post(`${BASE}/join`, { code });
    const dine = readDine();
    if (dine && dine.tableId !== groupTab.table.id) {
      writeDine({
        ...dine,
        tableId: groupTab.table.id,
        tableNumber: groupTab.table.tableNumber,
        table: tableLabel(groupTab.table.tableNumber),
        section: groupTab.table.section || dine.section,
      });
    }
    return view(groupTab);
  } catch (err) {
    if (err.status === 401) throw conflict('auth_required', 'Sign in to join a Group Tab');
    if (err.status === 409 && /another Group Tab/.test(err.message))
      throw conflict('on_other_tab', err.message);
    throw err;
  }
}

/* ------------------------------------------------------------------ manage */

const liveTab = async () => {
  const tab = await getGroupTab();
  if (!tab || tab.status === 'settled') throw apiError('No open Group Tab', 404);
  return tab;
};

/** limit in rupees, or null for no limit. */
export async function updateTabLimit(limit) {
  const tab = await liveTab();
  const { groupTab } = await http.patch(`${BASE}/${tab.id}`, {
    limitInPaise: limit == null ? null : Math.round(limit * 100),
  });
  return view(groupTab);
}

export async function removeMember(memberId) {
  const tab = await liveTab();
  const { groupTab } = await http.delete(`${BASE}/${tab.id}/members/${memberId}`);
  return view(groupTab);
}

/**
 * Host: close a tab nobody has ordered on. With orders on it there's nothing to close —
 * the tab is settled from the bill instead, so this returns the tab unchanged.
 */
export async function closeGroupTab() {
  const tab = await liveTab();
  if (tab.spent > 0) return tab;
  await http.delete(`${BASE}/${tab.id}`);
  writeLast(null);
  return null;
}

/** Leave the tab you joined. The host closes theirs instead (see closeGroupTab). */
export async function leaveGroupTab() {
  const tab = await getGroupTab();
  if (!tab) return null;
  if (tab.status === 'settled') {
    writeLast(null);
    return null;
  }
  if (tab.isHost) return closeGroupTab();
  await http.delete(`${BASE}/${tab.id}/members/${tab.you.id}`);
  writeLast(null);
  return null;
}

/** No notification channel yet: reminding means asking friends in person or by chat. */
export async function remindMembers(memberId) {
  return { reminded: memberId || 'all' };
}

/* --------------------------------------------------------------- settling */

/**
 * Host picks how to split. `custom` is { memberId: rupees }; it may be off by up to ₹1 from
 * the bill (people type whole rupees), and the host's share takes up the difference.
 */
export async function requestSettlement({ mode, custom }) {
  const tab = await liveTab();
  let entries;
  if (mode === 'custom') {
    const total = Math.round(tab.billed * 100);
    entries = Object.entries(custom || {}).map(([userId, v]) => ({
      userId,
      amountInPaise: Math.max(0, Math.round((Number(v) || 0) * 100)),
    }));
    const diff = total - entries.reduce((a, e) => a + e.amountInPaise, 0);
    if (Math.abs(diff) > 100)
      throw apiError(`The amounts must add up to ₹${tab.billed.toLocaleString('en-IN')}`);
    const host = entries.find(
      (e) => e.userId === tab.allMembers.find((m) => m.role === 'host')?.id,
    );
    if (host) host.amountInPaise = Math.max(0, host.amountInPaise + diff);
  }
  const { groupTab } = await http.post(`${BASE}/${tab.id}/settlement`, {
    mode,
    ...(entries ? { custom: entries } : {}),
  });
  return view(groupTab);
}

/** Host takes the split back while nobody has paid: the tab opens for orders again. */
export async function cancelSettlement() {
  const tab = await liveTab();
  const { groupTab } = await http.delete(`${BASE}/${tab.id}/settlement`);
  return view(groupTab);
}

/** Host takes over everyone's unpaid shares. */
export async function coverRest() {
  const tab = await liveTab();
  const { groupTab } = await http.post(`${BASE}/${tab.id}/cover`);
  return view(groupTab);
}

const METHOD_LABEL = {
  online: 'Online',
  upi: 'UPI',
  card: 'Card',
  cash: 'Cash',
  netbanking: 'Net Banking',
  wallet: 'Wallet',
};

/**
 * What a payment screen target costs:
 *   group     → host pays the whole tab (asks for a "together" split first if needed)
 *   share     → your own unpaid share
 *   remaining → host: your share plus everyone else's unpaid ones
 */
export async function groupPaymentIntent(target) {
  const tab = await liveTab();
  const s = tab.settlement;
  const mine = tab.myShares.reduce((a, x) => a + x.amount, 0);
  let amount;
  let note = null;
  if (target.type === 'group') {
    amount = s ? mine : tab.billed;
    if (!s && tab.waitingOrders)
      throw apiError(
        'Some orders are still being prepared. You can pay once everything is served.',
        409,
      );
  } else if (target.type === 'share') {
    if (!mine) throw apiError('You have nothing left to pay on this tab', 409);
    amount = mine;
  } else {
    const others = (s?.shares || []).filter((x) => !x.you && x.status === 'unpaid');
    amount = mine + others.reduce((a, x) => a + x.amount, 0);
    if (others.length)
      note = `Includes ${others.length} unpaid ${others.length === 1 ? 'share' : 'shares'} you’re covering`;
  }
  return {
    title: tab.name,
    venue: tab.venue,
    table: tab.table,
    amount,
    note,
    items: tab.items,
    members: tab.members.length,
    totals: { subtotal: amount, total: amount, gst: 0 },
    saving: 0,
  };
}

/**
 * Pay a Group Tab target. `method` is upi | card | netbanking | wallet (opens Razorpay on it)
 * or 'table' (asks staff to come and collect; they mark it paid in the restaurant app).
 */
export async function payGroup(target, method, label) {
  let tab = await liveTab();
  if (target.type === 'group' && !tab.settlement)
    tab = await requestSettlement({ mode: 'together' });
  if (
    target.type === 'remaining' &&
    tab.settlement?.shares.some((x) => !x.you && x.status === 'unpaid')
  )
    tab = await coverRest();

  const shares = tab.myShares;
  const amount = shares.reduce((a, x) => a + x.amount, 0);
  if (!shares.length) throw apiError('You have nothing left to pay on this tab', 409);

  if (method === 'table') {
    await requestService({
      type: 'waiter',
      note: `Group Tab "${tab.name}" — please collect ₹${amount.toLocaleString('en-IN')} at the table`,
    });
    return { requested: true, amount, method: label, at: new Date().toISOString() };
  }

  let last = tab;
  for (const share of shares) {
    const init = await http.post(`${BASE}/${tab.id}/shares/${share.id}/pay`);
    const proof = await checkoutPayment(init, method);
    const { groupTab } = await http.post(`${BASE}/payment/complete`, proof);
    last = await view(groupTab);
  }
  return {
    receiptId: last.code,
    amount,
    method: label,
    at: new Date().toISOString(),
    saving: 0,
    settled: last.status === 'settled',
    tab: last,
  };
}
