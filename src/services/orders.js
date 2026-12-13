import { http } from '@/api/client';

import { toOrder } from './mappers';
import { itemsById } from './menu';
import { apiError } from './request';
import { readDine, touchDine } from './session';

/**
 * The raw backend orders you placed during this visit — anything still active at this
 * restaurant, plus finished ones since you scanned in — each with its bill. One request:
 * the server filters by restaurant and visit start, and attaches the bills. Oldest first.
 */
export async function visitOrders() {
  const dine = readDine();
  if (!dine) return [];
  let orders;
  try {
    ({ orders = [] } = await http.get('/public/orders/my', {
      restaurantId: dine.restaurantId,
      since: new Date(new Date(dine.startedAt).getTime() - 60 * 1000).toISOString(),
      details: 'true',
      limit: '50',
    }));
  } catch (err) {
    if (err.status === 401) return []; // not signed in: nothing ordered yet
    throw err;
  }
  return orders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

/** Orders you placed at this visit, with live kitchen status, oldest first. */
export async function getTableOrders() {
  const [orders, menu] = await Promise.all([visitOrders(), itemsById()]);
  // An order still running keeps the table session alive.
  if (orders.some((o) => !['completed', 'cancelled'].includes(o.status))) touchDine();
  return orders.map((o) => toOrder(o, { bill: o.bill, itemsById: menu }));
}

/** One of your orders, with its bill (one request; the menu comes from the cache). */
export async function getOrder(id) {
  let order;
  try {
    ({ order } = await http.get(`/public/orders/${id}`));
  } catch (err) {
    if (err.status === 404 || err.status === 400) throw apiError('Order not found', 404);
    throw err;
  }
  return toOrder(order, { bill: order.bill, itemsById: await itemsById() });
}
