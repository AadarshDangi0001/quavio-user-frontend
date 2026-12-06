import { db } from '@/mocks/db';
import { cardView } from '@/mocks/dine';

import { apiError, call } from './request';

/** Home screen: cards ready to use, cards close to unlocking, and lifetime savings. */
export const getHomeCards = () =>
  call(
    () => {
      const all = db.demo.noCards ? [] : db.cards.map(cardView);
      return {
        cards: all.filter((c) => c.status === 'available'),
        almostThere: all
          .filter((c) => c.status === 'collecting' && c.progress.done / c.progress.total >= 0.7)
          .slice(0, 2),
        savings: {
          total: db.demo.noCards ? 0 : db.savings.total,
          visits: db.savings.visits,
          restaurants: db.savings.restaurants,
        },
      };
    },
    { url: '/me/cards/summary' },
  );

export const getCards = () =>
  call(() => (db.demo.noCards ? [] : db.cards.map(cardView)), { url: '/me/cards' });

export const getCard = (id) =>
  call(
    () => {
      const c = db.cards.find((x) => x.id === id);
      if (!c) throw apiError('Card not found', 404);
      return cardView(c);
    },
    { url: `/me/cards/${id}` },
  );

export const getSavings = (range = 'all') =>
  call(
    () => {
      const days = { month: 31, '3m': 92, all: Infinity }[range] ?? Infinity;
      const from = Date.now() - days * 86400000;
      return {
        ...db.savings,
        history: db.savings.history.filter(
          (h) => new Date(h.date).getTime() >= from || days === Infinity,
        ),
      };
    },
    { url: '/me/savings', params: { range } },
  );
