import { db, itemById, nextSeq, save, sum } from '@/mocks/db';
import { cardView, cartView, currentTab, ME, orderView, tabView } from '@/mocks/dine';

import { apiError, call, nextId } from './request';

export const getCart = () => call(() => cartView(), { url: '/dine/cart' });

const sameOptions = (a = [], b = []) =>
  a.length === b.length && a.every((o) => b.some((x) => x.group === o.group && x.id === o.id));

/**
 * Add a dish. `options` are the picks from the Customise sheet: [{ group, id, label, price }].
 * Identical picks merge into one line.
 */
export const addToCart = ({ itemId, qty = 1, options = [], note = '' }) =>
  call(
    () => {
      if (!db.dine) throw apiError('Scan your table QR to start ordering');
      const item = itemById(itemId);
      if (!item) throw apiError('This dish is no longer available', 404);
      if (!item.available) throw apiError(`${item.name} is unavailable right now`);
      const existing = db.cart.lines.find(
        (l) => l.itemId === itemId && sameOptions(l.options, options) && (l.note || '') === note,
      );
      if (existing) existing.qty += qty;
      else
        db.cart.lines.push({
          id: nextId('line'),
          itemId,
          name: item.name,
          image: item.image,
          veg: item.veg,
          basePrice: item.price,
          unitPrice: item.price + sum(options, (o) => o.price || 0),
          qty,
          options,
          note,
        });
      save();
      return cartView();
    },
    { method: 'post', url: '/dine/cart/lines', data: { itemId, qty, options, note } },
  );

export const updateCartLine = (lineId, qty) =>
  call(
    () => {
      const line = db.cart.lines.find((l) => l.id === lineId);
      if (!line) throw apiError('That item is no longer in your cart', 404);
      if (qty <= 0) db.cart.lines = db.cart.lines.filter((l) => l.id !== lineId);
      else line.qty = Math.min(qty, 20);
      save();
      return cartView();
    },
    { method: 'patch', url: `/dine/cart/lines/${lineId}`, data: { qty } },
  );

export const clearCart = () =>
  call(
    () => {
      db.cart = { lines: [], coupon: null, cardId: null };
      save();
      return cartView();
    },
    { method: 'delete', url: '/dine/cart' },
  );

export const applyCoupon = (code) =>
  call(
    () => {
      const c = code.trim().toUpperCase();
      if (c !== 'WELCOME10') throw apiError('This coupon isn’t valid at this venue');
      db.cart.coupon = c;
      save();
      return cartView();
    },
    { method: 'post', url: '/dine/cart/coupon', data: { code } },
  );

export const removeCoupon = () =>
  call(
    () => {
      db.cart.coupon = null;
      save();
      return cartView();
    },
    { method: 'delete', url: '/dine/cart/coupon' },
  );

/** Quavio Cards that can be used at this venue (C-03). */
export const getRedeemableCards = () =>
  call(
    () => {
      const subtotal = sum(db.cart.lines, (l) => l.unitPrice * l.qty);
      return db.cards
        .filter((c) => c.venueId === db.dine?.venueId)
        .map((c) => ({
          ...cardView(c),
          eligible: c.status === 'available' && (!c.minSpend || subtotal >= c.minSpend),
        }));
    },
    { url: '/dine/cart/cards' },
  );

export const applyCard = (cardId) =>
  call(
    () => {
      db.cart.cardId = cardId;
      save();
      return cartView();
    },
    { method: 'post', url: '/dine/cart/card', data: { cardId } },
  );

export const removeCard = () =>
  call(
    () => {
      db.cart.cardId = null;
      save();
      return cartView();
    },
    { method: 'delete', url: '/dine/cart/card' },
  );

/**
 * Send the cart to the kitchen.
 *   payMode: 'group'  → added to the Group Tab (host settles)
 *            'online' → pay for this order now (client goes to the payment screen)
 *            'later'  → stays unpaid on the table bill
 */
export const placeOrder = ({ payMode = 'later' } = {}) =>
  call(
    () => {
      if (!db.dine) throw apiError('Scan your table QR to start ordering');
      if (!db.cart.lines.length) throw apiError('Your cart is empty');
      const tab = currentTab();
      if (payMode === 'group') {
        if (!tab || tab.status !== 'open')
          throw apiError('Your Group Tab is closed. Choose another way to pay.');
        const view = tabView(tab);
        const subtotal = sum(db.cart.lines, (l) => l.unitPrice * l.qty);
        if (view.limit != null && view.spent + subtotal > view.limit)
          throw Object.assign(
            apiError(`This order goes past the ${tab.name} limit. Ask the host to update it.`, 409),
            { code: 'limit_exceeded' },
          );
      }
      const order = {
        id: `ord_${nextSeq()}`,
        number: db.seq,
        venueId: db.dine.venueId,
        sessionId: db.dine.id,
        table: db.dine.table,
        placedAt: new Date().toISOString(),
        payMode,
        paid: false,
        groupTabId: payMode === 'group' ? tab.id : null,
        memberId: ME,
        lines: db.cart.lines.map((l) => ({ ...l })),
        coupon: db.cart.coupon,
        cardId: db.cart.cardId,
      };
      db.orders.push(order);
      // Coupons and cards are settled on the final bill.
      if (db.cart.coupon) db.bill.coupon = db.cart.coupon;
      if (db.cart.cardId) db.bill.cardId = db.cart.cardId;
      db.cart = { lines: [], coupon: null, cardId: null };
      db.notifications.unshift({
        id: nextId('n'),
        kind: 'order',
        title: `Order Received · ${db.dine.venueId === 'skygarden' ? 'Skygarden' : 'Venue'}`,
        body: `${order.lines.map((l) => `${l.name} ×${l.qty}`).join(' and ')} sent to the kitchen.`,
        at: order.placedAt,
        read: false,
      });
      save();
      return orderView(order);
    },
    { method: 'post', url: '/dine/orders', data: { payMode } },
  );

/** Shareable link for the current bill (C-06). */
export const shareBill = ({ allowPay = true } = {}) =>
  call(() => ({ url: `quavio.app/b/QV-${db.seq}`, allowPay }), {
    method: 'post',
    url: '/dine/bill/share',
    data: { allowPay },
  });
