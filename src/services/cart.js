import { http } from '@/api/client';

import { toOrder, totalsFor } from './mappers';
import { itemsById, loadMenu } from './menu';
import { apiError, nextId } from './request';
import { readDine, touchDine } from './session';
import { getVenue, syncMovedTable } from './venue';

/**
 * The cart lives in this browser (the backend has no cart): one per restaurant, kept in
 * localStorage. Placing the order sends it to POST /public/orders.
 */
const KEY = 'quavio.guest.cart.v1';
const MAX_LINES = 20;
const MAX_QTY = 50;

const empty = (restaurantId) => ({ restaurantId, lines: [], coupon: null });

function readCart() {
  const rid = readDine()?.restaurantId || null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.restaurantId === rid) return saved;
  } catch {
    /* corrupted storage: start empty */
  }
  return empty(rid);
}

function writeCart(cart) {
  localStorage.setItem(KEY, JSON.stringify(cart));
  return cart;
}

const subtotalOf = (lines) =>
  Math.round(lines.reduce((a, l) => a + l.unitPrice * l.qty, 0) * 100) / 100;

async function suggestionsFor(lines) {
  try {
    const { items } = await loadMenu();
    const inCart = new Set(lines.map((l) => l.itemId));
    const pool = items.filter((i) => i.available && !inCart.has(i.id) && !i.groups.length);
    const popular = pool.filter((i) => i.popular || i.badge);
    return (popular.length >= 3 ? popular : pool).slice(0, 3);
  } catch {
    return [];
  }
}

/** The restaurant's GST % (0 if it can't be read). */
async function gstRate() {
  try {
    return (await getVenue()).gstRate || 0;
  } catch {
    return 0;
  }
}

/**
 * Cart totals: item total + GST at the restaurant's rate (as the bill will charge). A coupon
 * is only checked by the backend once the order exists, so until then it shows as
 * "applied when you order" and isn't taken off here.
 */
async function cartView(cart = readCart()) {
  const subtotal = subtotalOf(cart.lines);
  const coupon = cart.coupon ? { code: cart.coupon, amount: 0, pending: true } : null;
  return {
    lines: cart.lines,
    count: cart.lines.reduce((a, l) => a + l.qty, 0),
    ...totalsFor(subtotal, coupon, cart.lines.length ? await gstRate() : 0),
    suggestions: cart.lines.length ? await suggestionsFor(cart.lines) : [],
  };
}

export const getCart = () => cartView();

const sameOptions = (a = [], b = []) =>
  a.length === b.length && a.every((o) => b.some((x) => x.group === o.group && x.id === o.id));

/**
 * Add a dish. `options` are the picks from the Customise sheet: [{ group, id, label, price }]
 * where group is 'portion' (half/full) or 'addons'. Identical picks merge into one line.
 */
export async function addToCart({ itemId, qty = 1, options = [], note = '', replaceLineId }) {
  if (!readDine()) throw apiError('Scan your table QR to start ordering');
  const { items } = await loadMenu();
  const item = items.find((i) => i.id === itemId);
  if (!item) throw apiError('This dish is no longer available', 404);
  if (!item.available) throw apiError(`${item.name} is unavailable right now`);
  const cart = readCart();
  let index = cart.lines.length;
  if (replaceLineId != null) {
    index = cart.lines.findIndex((line) => line.id === replaceLineId && line.itemId === itemId);
    if (index < 0) throw apiError('That item is no longer in your cart', 404);
    cart.lines.splice(index, 1);
  }
  const kitchenNote = String(note || '')
    .trim()
    .slice(0, 140);
  const existing = cart.lines.find(
    (l) => l.itemId === itemId && sameOptions(l.options, options) && (l.note || '') === kitchenNote,
  );
  if (existing && replaceLineId != null && existing.qty + qty > MAX_QTY)
    throw apiError(`You can have up to ${MAX_QTY} of the same dish`);
  if (existing) existing.qty = Math.min(existing.qty + qty, MAX_QTY);
  else {
    if (cart.lines.length >= MAX_LINES)
      throw apiError(`An order can have up to ${MAX_LINES} different dishes`);
    cart.lines.splice(index, 0, {
      id: replaceLineId ?? nextId('line'),
      itemId,
      name: item.name,
      image: item.image,
      veg: item.veg,
      basePrice: item.price,
      unitPrice: item.price + options.reduce((a, o) => a + (o.price || 0), 0),
      qty: Math.min(qty, MAX_QTY),
      options,
      note: kitchenNote,
      pricingType: options.find((o) => o.group === 'portion')?.id || item.defaultPricingType,
      addonIds: options.filter((o) => o.group === 'addons').map((o) => o.id),
    });
  }
  return cartView(writeCart(cart));
}

export async function updateCartLine(lineId, qty) {
  const cart = readCart();
  const line = cart.lines.find((l) => l.id === lineId);
  if (!line) throw apiError('That item is no longer in your cart', 404);
  if (qty <= 0) cart.lines = cart.lines.filter((l) => l.id !== lineId);
  else line.qty = Math.min(qty, MAX_QTY);
  return cartView(writeCart(cart));
}

export async function clearCart() {
  return cartView(writeCart(empty(readDine()?.restaurantId || null)));
}

/** Keep the code; the backend checks it right after the order is placed. */
export async function applyCoupon(code) {
  const c = String(code || '')
    .trim()
    .toUpperCase();
  if (!c) throw apiError('Enter a coupon code');
  if (c.length > 30) throw apiError('That code is too long');
  const cart = readCart();
  cart.coupon = c;
  return cartView(writeCart(cart));
}

export async function removeCoupon() {
  const cart = readCart();
  cart.coupon = null;
  return cartView(writeCart(cart));
}

/**
 * Send the cart to the kitchen (POST /public/orders). Needs sign-in.
 * When you're on a Group Tab, the backend puts the order on the tab (and refuses it if it
 * would go past the tab's limit, or while the host is settling).
 * Returns the order; `couponError` is set when the cart's coupon was refused.
 */
export async function placeOrder({ payMode = 'later' } = {}) {
  if (!readDine()) throw apiError('Scan your table QR to start ordering');
  const cart = readCart();
  if (!cart.lines.length) throw apiError('Your cart is empty');
  // If staff moved your party, send this order to the table you're at now.
  await syncMovedTable().catch(() => null);
  const dine = readDine();

  // The coupon goes with the order: the backend applies it before the kitchen can accept
  // (auto-accepted orders start "preparing", when a coupon could no longer be added).
  let placed;
  let couponError = null;
  try {
    ({ order: placed, couponError = null } = await http.post('/public/orders', {
      tableId: dine.tableId,
      ...(cart.coupon ? { couponCode: cart.coupon } : {}),
      items: cart.lines.map((l) => ({
        foodId: l.itemId,
        quantity: l.qty,
        ...(l.pricingType ? { pricingType: l.pricingType } : {}),
        ...(l.addonIds?.length ? { addonIds: l.addonIds } : {}),
        ...(l.note ? { note: l.note } : {}),
      })),
    }));
  } catch (err) {
    if (err.status === 401) throw apiError('Sign in to place your order', 401, 'auth_required');
    if (err.status === 409 && /limit/.test(err.message))
      throw apiError(err.message, 409, 'limit_exceeded');
    throw err;
  }

  writeCart(empty(dine.restaurantId));
  touchDine();
  const order = toOrder(placed, { itemsById: await itemsById() });
  return { ...order, payMode: order.groupTabId ? 'group' : payMode, couponError };
}

/** Shareable link for the current bill (no backend yet: a link to this table). */
export const shareBill = async ({ allowPay = true } = {}) => {
  const dine = readDine();
  return {
    url: dine ? `${window.location.origin}/t/${dine.tableId}` : window.location.origin,
    allowPay,
  };
};
