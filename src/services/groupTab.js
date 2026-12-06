import { friendOrders, friends } from '@/mocks/data/seed';
import { db, nextSeq, round2, save } from '@/mocks/db';
import { billView, currentTab, externalTab, ME, tabView } from '@/mocks/dine';

import { apiError, call } from './request';

const conflict = (code, message) => Object.assign(apiError(message, 409), { code });

/** The open Group Tab at this table, or null. */
export const getGroupTab = () => call(() => tabView(), { url: '/dine/group-tab' });

function guardNewTab() {
  if (!db.dine) throw apiError('Scan your table QR first');
  if (!db.auth.token) throw conflict('auth_required', 'Sign in to start a Group Tab');
  const tab = currentTab();
  if (tab && tab.status === 'open') {
    if (tab.role === 'host') throw conflict('has_open_tab', 'You already have an open Group Tab');
    throw conflict('on_other_tab', 'You are already on another Group Tab');
  }
}

/** Throws a coded error if starting/joining isn't possible right now (used before showing GT-02 / GT-10). */
export const canStartGroupTab = () =>
  call(
    () => {
      guardNewTab();
      return { ok: true };
    },
    { url: '/dine/group-tab/eligibility' },
  );

export const startGroupTab = ({ name, limit }) =>
  call(
    () => {
      if (!name?.trim()) throw apiError('Give your Group Tab a name');
      if (limit != null && limit < 100) throw apiError('Set a limit of at least ₹100');
      guardNewTab();
      db.groupTab = {
        id: `gt_${nextSeq()}`,
        name: name.trim(),
        code: db.seq === 1047 ? '482916' : String(100000 + Math.floor(Math.random() * 899999)),
        venueId: db.dine.venueId,
        table: db.dine.table,
        sessionId: db.dine.id,
        limit: limit ?? null,
        role: 'host',
        status: 'open',
        createdAt: new Date().toISOString(),
        demoFriends: true,
        members: [
          {
            id: ME,
            name: db.user.name,
            role: 'host',
            tone: 'brand',
            joinedAt: new Date().toISOString(),
          },
        ],
        settlement: null,
      };
      save();
      return tabView();
    },
    { method: 'post', url: '/dine/group-tab', data: { name, limit } },
  );

/** Find a tab by its 6-digit join code (GT-10 preview). */
export const lookupGroupTab = (code) =>
  call(
    () => {
      if (!/^\d{6}$/.test(code)) throw apiError('Enter the 6-digit code');
      if (code === '000000') throw apiError('No open Group Tab uses that code', 404);
      return {
        code,
        name: externalTab.name,
        hostName: externalTab.host.name.split(' ')[0],
        table: db.dine?.table || externalTab.table,
        joined: 3,
      };
    },
    { url: `/dine/group-tab/lookup/${code}` },
  );

export const joinGroupTab = (code) =>
  call(
    () => {
      if (!/^\d{6}$/.test(code)) throw apiError('Enter the 6-digit code');
      guardNewTab();
      const id = `gt_${nextSeq()}`;
      const others = [
        { ...externalTab.host, role: 'host' },
        ...friends.filter((f) => f.id !== 'u_piyush').map((f) => ({ ...f, role: 'member' })),
      ];
      db.groupTab = {
        id,
        name: externalTab.name,
        code,
        venueId: db.dine.venueId,
        table: db.dine.table,
        sessionId: db.dine.id,
        limit: externalTab.limit,
        role: 'member',
        host: externalTab.host,
        status: 'open',
        createdAt: new Date(Date.now() - 40 * 60000).toISOString(),
        members: [
          ...others.map((m) => ({
            ...m,
            joinedAt: new Date(Date.now() - 30 * 60000).toISOString(),
          })),
          {
            id: ME,
            name: db.user.name,
            role: 'member',
            tone: 'brand',
            joinedAt: new Date().toISOString(),
          },
        ],
        settlement: null,
      };
      // Orders the others already placed.
      const seeded = {
        u_rohan: friendOrders.u_piyush,
        u_aadarsh: friendOrders.u_aadarsh,
        u_harshith: friendOrders.u_harshith,
      };
      Object.entries(seeded).forEach(([memberId, lines], i) => {
        db.orders.push({
          id: `ord_${nextSeq()}`,
          number: db.seq,
          venueId: db.dine.venueId,
          sessionId: db.dine.id,
          table: db.dine.table,
          placedAt: new Date(Date.now() - (25 - i * 5) * 60000).toISOString(),
          payMode: 'group',
          paid: false,
          groupTabId: id,
          memberId,
          lines: lines.map((l, j) => ({
            id: `l_${memberId}_${j}`,
            ...l,
            unitPrice: l.price,
            options: [],
          })),
        });
      });
      save();
      return tabView();
    },
    { method: 'post', url: '/dine/group-tab/join', data: { code } },
  );

export const updateTabLimit = (limit) =>
  call(
    () => {
      const tab = currentTab();
      if (!tab) throw apiError('No open Group Tab', 404);
      const view = tabView(tab);
      if (limit != null && limit <= view.spent)
        throw apiError(
          `The new limit must be higher than what’s already been spent (₹${view.spent})`,
        );
      tab.limit = limit;
      save();
      return tabView();
    },
    { method: 'patch', url: '/dine/group-tab', data: { limit } },
  );

export const removeMember = (memberId) =>
  call(
    () => {
      const tab = currentTab();
      const m = tab?.members.find((x) => x.id === memberId);
      if (!m) throw apiError('Member not found', 404);
      m.removed = true;
      save();
      return tabView();
    },
    { method: 'delete', url: `/dine/group-tab/members/${memberId}` },
  );

export const closeGroupTab = () =>
  call(
    () => {
      const tab = currentTab();
      if (!tab) throw apiError('No open Group Tab', 404);
      tab.status = 'closed';
      tab.closedAt = new Date().toISOString();
      save();
      return tabView();
    },
    { method: 'post', url: '/dine/group-tab/close' },
  );

/** Leave a tab you joined (or close one you host) so you can start/join another. */
export const leaveGroupTab = () =>
  call(
    () => {
      db.groupTab = null;
      db.demo.removedFromTab = false;
      save();
      return null;
    },
    { method: 'post', url: '/dine/group-tab/leave' },
  );

export const remindMembers = (memberId) =>
  call(() => ({ reminded: memberId || 'all' }), {
    method: 'post',
    url: '/dine/group-tab/remind',
    data: { memberId },
  });

/**
 * Host picks how to settle (ST-04).
 *   together   → host pays everything
 *   equal      → everyone pays the same
 *   individual → each pays for what they ordered (+ their GST share)
 *   custom     → { custom: { memberId: amount } }
 */
export const requestSettlement = ({ mode, custom = {} }) =>
  call(
    () => {
      const tab = currentTab();
      if (!tab) throw apiError('No Group Tab to settle', 404);
      if (tab.status === 'open') {
        tab.status = 'closed';
        tab.closedAt = new Date().toISOString();
      }
      const bill = billView();
      const total = bill.group.totals.total;
      const ratio = bill.group.subtotal ? total / bill.group.subtotal : 1;
      const members = bill.tab.members;
      let shares;
      if (mode === 'together')
        shares = [{ memberId: ME, name: 'You', you: true, amount: total, status: 'unpaid' }];
      else
        shares = members.map((m) => {
          const amount =
            mode === 'equal'
              ? round2(total / members.length)
              : mode === 'individual'
                ? round2(m.spent * ratio)
                : round2(Number(custom[m.id]) || 0);
          return {
            memberId: m.id,
            name: m.name,
            tone: m.tone,
            you: m.you,
            amount,
            status: 'unpaid',
          };
        });
      if (mode === 'custom') {
        const assigned = shares.reduce((a, s) => a + s.amount, 0);
        if (Math.abs(assigned - total) > 1)
          throw apiError(`Amounts add up to ₹${assigned}, but the bill is ₹${total}`);
      }
      tab.settlement = { mode, total, shares, requestedAt: new Date().toISOString() };
      save();
      return tabView();
    },
    { method: 'post', url: '/dine/group-tab/settlement', data: { mode, custom } },
  );

/* ---- Demo hooks (the screen index uses these to show states that depend on other people) ---- */

/** The host of a tab you joined asks everyone to split equally (ST-09). */
export const demoHostSplits = () =>
  call(() => {
    const tab = currentTab();
    if (!tab || tab.role !== 'member')
      throw apiError('Join a Group Tab first (Group Tab → Enter code)');
    const bill = billView();
    const total = bill.group.totals.total;
    const members = bill.tab.members;
    tab.status = 'closed';
    tab.settlement = {
      mode: 'equal',
      total,
      requestedAt: new Date().toISOString(),
      shares: members.map((m, i) => ({
        memberId: m.id,
        name: m.name,
        you: m.you,
        amount: round2(total / members.length),
        status: m.you ? 'unpaid' : i < 2 ? 'paid' : 'link-sent',
      })),
      requestedBy: tab.host.name.split(' ')[0],
    };
    save();
    return tabView();
  });

/** The host removes you from their tab (GT-13). */
export const demoRemovedFromTab = () =>
  call(() => {
    const tab = currentTab();
    if (!tab || tab.role !== 'member')
      throw apiError('Join a Group Tab first (Group Tab → Enter code)');
    db.demo.removedFromTab = true;
    db.groupTab = null;
    save();
    return true;
  });

export const consumeRemovedNotice = () =>
  call(() => {
    const was = db.demo.removedFromTab;
    db.demo.removedFromTab = false;
    save();
    return { removed: was, tabName: externalTab.name };
  });
