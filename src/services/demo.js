import { db, resetDb, save } from '@/mocks/db';

import { addToCart, placeOrder } from './cart';
import { demoHostSplits, demoRemovedFromTab, joinGroupTab, startGroupTab } from './groupTab';
import { scanTable } from './venue';

/**
 * Shortcuts for the /screens index so every state in the design can be reached in one tap.
 * Mock-only: written for the old dummy-data app. Sign-in, the table, the menu, cart, orders
 * and bills are real API calls now, so most of these scenarios no longer apply.
 */
const signIn = () => {
  db.auth.token = 'mock.demo';
  db.auth.guest = false;
  db.auth.onboarded = true;
  save();
};

export const SCENARIOS = {
  fresh: { label: 'First launch (logged out)', run: async () => resetDb() },
  signedIn: {
    label: 'Signed in · not at a table',
    run: async () => {
      resetDb();
      signIn();
    },
  },
  seated: {
    label: 'Seated at Skygarden T-04',
    run: async () => {
      resetDb();
      signIn();
      await scanTable();
    },
  },
  cart: {
    label: 'Seated with 3 dishes in the cart',
    run: async () => {
      resetDb();
      signIn();
      await scanTable();
      await addToCart({ itemId: 'mast-dosa', qty: 1 });
      await addToCart({ itemId: 'vanilla-apple-pie', qty: 2 });
      await addToCart({
        itemId: 'cold-coffee',
        qty: 2,
        options: [{ group: 'sugar', id: 'less', label: 'Less Sugar', price: 0 }],
      });
    },
  },
  ordered: {
    label: 'Seated with 2 orders (bill unpaid)',
    run: async () => {
      resetDb();
      signIn();
      await scanTable();
      await addToCart({
        itemId: 'paneer-tikka',
        qty: 2,
        options: [{ group: 'modify', id: 'extra-spicy', label: 'Extra Spicy', price: 0 }],
      });
      await addToCart({ itemId: 'butter-chicken', qty: 1 });
      await addToCart({ itemId: 'dal-makhani', qty: 1 });
      await placeOrder({ payMode: 'later' });
      await addToCart({ itemId: 'garlic-naan', qty: 3 });
      await addToCart({ itemId: 'cold-brew-coffee', qty: 2 });
      await placeOrder({ payMode: 'later' });
      db.bill.coupon = 'WELCOME10';
      save();
    },
  },
  host: {
    label: 'Hosting “Friday Night” (friends join live)',
    run: async () => {
      resetDb();
      signIn();
      await scanTable();
      await startGroupTab({ name: 'Friday Night', limit: 2000 });
      db.groupTab.createdAt = new Date(Date.now() - 60000).toISOString();
      save();
      await addToCart({ itemId: 'kejriwal-toast', qty: 1 });
      await addToCart({
        itemId: 'cold-coffee',
        qty: 1,
        options: [{ group: 'milk', id: 'oat', label: 'Oat milk', price: 0 }],
      });
      await placeOrder({ payMode: 'group' });
    },
  },
  hostNearLimit: {
    label: 'Host · tab at 92% of its limit',
    run: async () => {
      await SCENARIOS.host.run();
      // Host ₹600 + friends ₹1,320 = ₹1,920 → 92% of ₹2,080.
      db.groupTab.limit = 2080;
      save();
    },
  },
  member: {
    label: 'Member of Rohan’s “Friday Night”',
    run: async () => {
      resetDb();
      signIn();
      await scanTable();
      await joinGroupTab('482916');
      await addToCart({ itemId: 'butter-chicken-bao', qty: 1 });
      await addToCart({ itemId: 'masala-chaas', qty: 1 });
      await placeOrder({ payMode: 'group' });
    },
  },
  memberSplit: {
    label: 'Member · host split the bill equally',
    run: async () => {
      await SCENARIOS.member.run();
      await demoHostSplits();
    },
  },
  memberRemoved: {
    label: 'Member · host removed you',
    run: async () => {
      await SCENARIOS.member.run();
      await demoRemovedFromTab();
    },
  },
  noCards: {
    label: 'Home with no Quavio Cards',
    run: async () => {
      resetDb();
      signIn();
      db.demo.noCards = true;
      save();
    },
  },
};

export const runScenario = (key) => SCENARIOS[key].run();
