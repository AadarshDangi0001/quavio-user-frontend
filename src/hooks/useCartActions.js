import { useCallback } from 'react';

import { useApp } from '@/context/appContext';
import { addToCart, updateCartLine } from '@/services/cart';
import { notify } from '@/utils/notify';

/**
 * Cart mutations that keep the header badge / sticky bar in sync.
 *   const { add, setQty, qtyOf } = useCartActions();
 */
export function useCartActions() {
  const { cart, setCart } = useApp();

  const add = useCallback(
    async (item, { qty = 1, options = [], note = '', silent } = {}) => {
      try {
        const next = await addToCart({ itemId: item.id, qty, options, note });
        setCart(next);
        if (!silent) notify(`${item.name} added to cart`);
        return next;
      } catch (err) {
        notify(err.message, { tone: 'error' });
        return null;
      }
    },
    [setCart],
  );

  const setQty = useCallback(
    async (lineId, qty) => {
      try {
        setCart(await updateCartLine(lineId, qty));
      } catch (err) {
        notify(err.message, { tone: 'error' });
      }
    },
    [setCart],
  );

  /** Total quantity of an item across all its customised lines. */
  const qtyOf = (itemId) =>
    (cart?.lines || []).filter((l) => l.itemId === itemId).reduce((a, l) => a + l.qty, 0);
  /** The single plain (uncustomised) line for an item, if any — lets list cards show a stepper. */
  const plainLine = (itemId) =>
    (cart?.lines || []).find((l) => l.itemId === itemId && !l.options.length && !l.note);

  return { add, setQty, qtyOf, plainLine };
}
