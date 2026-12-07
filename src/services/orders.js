import { http } from '@/api/client';

import { toOrder } from './mappers';
import { itemsById } from './menu';
import { apiError } from './request';
import { readDine, touchDine } from './session';

/** Your bills, keyed by order id (a bill exists once the order has been served). */
export async function billsByOrder() {
  try {
    const { bills = [] } = await http.get('/public/bills/my', { limit: '50' });
    return Object.fromEntries(bills.map((b) => [String(b.orderId), b]));
  } catch {
    return {};
  }
}

/**
 * The raw backend orders you placed during this visit: anything still active at this
 * restaurant, plus finished ones since you scanned in. Oldest first.
 */
export async function visitOrders() {
  const dine = readDine();
  if (!dine) return [];
  let orders;
  try {
    ({ orders = [] } = await http.get('/public/orders/my', { limit: '50' }));
  } catch (err) {
    if (err.status === 401) return []; // not signed in: nothing ordered yet
    throw err;
  }
  const since = new Date(dine.startedAt).getTime() - 60 * 1000;
  return orders
    .filter(
      (o) =>
        String(o.restaurantId) === dine.restaurantId &&
        (!['completed', 'cancelled'].includes(o.status) ||
          new Date(o.createdAt).getTime() >= since),
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

/** Orders you placed at this visit, with live kitchen status, oldest first. */
export async function getTableOrders() {
  const [orders, bills, menu] = await Promise.all([visitOrders(), billsByOrder(), itemsById()]);
  // An order still running keeps the table session alive.
  if (orders.some((o) => !['completed', 'cancelled'].includes(o.status))) touchDine();
  return orders.map((o) => toOrder(o, { bill: bills[String(o._id)], itemsById: menu }));
}

export async function getOrder(id) {
  let order;
  try {
    ({ order } = await http.get(`/public/orders/${id}`));
  } catch (err) {
    if (err.status === 404 || err.status === 400) throw apiError('Order not found', 404);
    throw err;
  }
  const [bills, menu] = await Promise.all([billsByOrder(), itemsById()]);
  return toOrder(order, { bill: bills[String(order._id)], itemsById: menu });
}
