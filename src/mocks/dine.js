import { suggestionIds } from './data/menu';
import { externalTab, otherTables, partners, venues } from './data/seed';
import { db, GST_RATE, itemById, lineTotal, round2, sum, tick, tickSettlement, totals } from './db';

/** Read models the services return. Kept apart from db.js so the shapes are easy to match to the API. */

export const ME = 'me';

export const currentTab = () => {
  tick();
  tickSettlement();
  const t = db.groupTab;
  if (!t || !db.dine || t.sessionId !== db.dine.id) return null;
  return t;
};

/* ---------------------------------------------------------------- cart */

export function cartView() {
  const lines = db.cart.lines;
  const subtotal = sum(lines, lineTotal);
  const card = db.cards.find((c) => c.id === db.cart.cardId) || null;
  return {
    lines,
    count: sum(lines, (l) => l.qty),
    card,
    ...totals(subtotal, { coupon: db.cart.coupon, cardId: db.cart.cardId }),
    suggestions: suggestionIds.map(itemById).filter(Boolean),
  };
}

/* -------------------------------------------------------------- orders */

const STEPS = ['received', 'preparing', 'ready', 'delivered'];

/** Kitchen progress is simulated from how long ago the order was placed. */
export function statusFor(placedAt, offset = 0) {
  const secs = (Date.now() - new Date(placedAt).getTime()) / 1000 - offset * 20;
  if (secs < 25) return 'received';
  if (secs < 150) return 'preparing';
  if (secs < 300) return 'ready';
  return 'delivered';
}

export function orderView(o) {
  const lines = o.lines.map((l, i) => ({ ...l, status: statusFor(o.placedAt, i) }));
  const lowest = Math.min(...lines.map((l) => STEPS.indexOf(l.status)));
  const status = STEPS[lowest];
  const mins = Math.max(1, 14 - Math.round((Date.now() - new Date(o.placedAt).getTime()) / 60000));
  return {
    ...o,
    lines,
    status,
    step: lowest,
    eta: status === 'delivered' ? null : `~${mins} min`,
    count: sum(lines, (l) => l.qty),
    subtotal: sum(lines, lineTotal),
  };
}

export const myOrders = () =>
  db.dine ? db.orders.filter((o) => o.sessionId === db.dine.id && o.memberId === ME) : [];

/* ---------------------------------------------------------- group tab */

const memberLines = (tab, memberId) =>
  db.orders
    .filter((o) => o.groupTabId === tab.id && o.memberId === memberId)
    .flatMap((o) => o.lines.map((l) => ({ ...l, placedAt: o.placedAt })));

export function tabView(tab = currentTab()) {
  if (!tab) return null;
  const members = tab.members.map((m) => {
    const lines = memberLines(tab, m.id);
    const last = lines.at(-1)?.placedAt;
    return {
      ...m,
      you: m.id === ME,
      lines,
      items: sum(lines, (l) => l.qty),
      spent: sum(lines, lineTotal),
      lastAt: last || null,
    };
  });
  const active = members.filter((m) => !m.removed);
  const spent = sum(members, (m) => m.spent);
  const you = members.find((m) => m.you);
  const limit = tab.limit ?? null;
  return {
    ...tab,
    venue: venues[tab.venueId],
    members: active,
    removed: members.filter((m) => m.removed),
    allMembers: members,
    you,
    isHost: tab.role === 'host',
    hostName: tab.role === 'host' ? you?.name : tab.host.name,
    spent,
    items: sum(members, (m) => m.items),
    limit,
    remaining: limit == null ? null : Math.max(0, limit - spent),
    percent: limit ? Math.min(1, spent / limit) : 0,
    nearLimit: limit ? spent / limit >= 0.9 : false,
  };
}

/* --------------------------------------------------------------- bill */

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

export const optionsLabel = (line) =>
  (line.options || []).map((o) => o.label).join(' · ') || line.note || '';

/**
 * Everything the Bills screen needs for the current table:
 * - solo guests: their own unpaid orders (+ any table they chose to cover)
 * - group tab: the whole tab (host settles) and "my bill" (what you ordered)
 */
export function billView() {
  if (!db.dine) return null;
  const venue = venues[db.dine.venueId];
  const tab = tabView();
  const orders = myOrders();
  const own = orders.filter((o) => o.payMode !== 'group');
  const unpaidOwn = own.filter((o) => !o.paid);
  const groupMine = tab ? orders.filter((o) => o.groupTabId === tab.id) : [];

  const ownLines = aggregate(unpaidOwn.flatMap((o) => o.lines));
  const ownSubtotal = sum(ownLines, lineTotal);
  const discounts = { coupon: db.bill.coupon, cardId: db.bill.cardId };
  const added = db.bill.addedTables.map((t) => {
    const other = otherTables[t];
    return { ...other, subtotal: sum(other.items, (i) => i.price * i.qty) };
  });
  const combinedSubtotal = ownSubtotal + sum(added, (t) => t.subtotal);

  const mineLines = aggregate(groupMine.flatMap((o) => o.lines).concat(ownLines));
  const mySubtotal = sum(mineLines, lineTotal);
  const myGst = round2(mySubtotal * GST_RATE);

  let group = null;
  if (tab) {
    const groupSubtotal = tab.spent;
    group = {
      subtotal: groupSubtotal,
      totals: totals(groupSubtotal, discounts),
      byMember: tab.allMembers
        .filter((m) => m.lines.length)
        .map((m) => ({ ...m, lines: aggregate(m.lines) })),
      lines: aggregate(tab.allMembers.flatMap((m) => m.lines)),
    };
  }

  return {
    venue,
    table: db.dine.table,
    at: db.dine.startedAt,
    method: db.bill.method,
    role: tab ? (tab.isHost ? 'host' : 'member') : 'solo',
    tab,
    settlement: tab?.settlement || null,
    coupon: db.bill.coupon,
    card: db.cards.find((c) => c.id === db.bill.cardId) || null,
    eligibleCard:
      db.cards.find(
        (c) => c.venueId === db.dine.venueId && c.status === 'available' && c.type === 'spark',
      ) || null,
    own: {
      lines: ownLines,
      orders: own,
      paidOrders: own.filter((o) => o.paid),
      subtotal: ownSubtotal,
      totals: totals(ownSubtotal, discounts),
      allPaid: own.length > 0 && unpaidOwn.length === 0,
    },
    mine: {
      lines: mineLines,
      groupLines: aggregate(groupMine.flatMap((o) => o.lines)),
      subtotal: mySubtotal,
      gst: myGst,
      total: round2(mySubtotal + myGst),
      addedToGroup: groupMine.length > 0,
    },
    group,
    added,
    combined: { subtotal: combinedSubtotal, totals: totals(combinedSubtotal, discounts) },
    hasOrders: orders.length > 0 || Boolean(tab?.spent),
  };
}

/* ------------------------------------------------------------- cards */

export const partnerById = (id) =>
  partners.find((p) => p.id === id) || {
    name: venues[id]?.name || 'Skygarden',
    initials: 'SG',
    area: venues[id]?.area || '',
  };

export function cardView(c) {
  const p = partnerById(c.venueId);
  return {
    ...c,
    venue: { name: c.venueName || p.name, initials: p.initials, area: p.area, tone: p.tone },
  };
}

export { externalTab };
