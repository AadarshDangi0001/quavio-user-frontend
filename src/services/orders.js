import { db } from '@/mocks/db';
import { myOrders, orderView } from '@/mocks/dine';

import { apiError, call } from './request';

/** Orders this guest placed at the current table, newest last, with live kitchen status. */
export const getTableOrders = () => call(() => myOrders().map(orderView), { url: '/dine/orders' });

export const getOrder = (id) =>
  call(
    () => {
      const o = db.orders.find((x) => x.id === id);
      if (!o) throw apiError('Order not found', 404);
      return orderView(o);
    },
    { url: `/dine/orders/${id}` },
  );
