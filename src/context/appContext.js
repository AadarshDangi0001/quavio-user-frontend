import { createContext, useContext } from 'react';

export const AppContext = createContext(null);

/**
 * useApp — signed-in user, the table you're dining at, the cart and the Group Tab.
 *   const { user, venue, table, cart, tab, refreshCart } = useApp();
 */
export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
