import { useCallback, useEffect, useMemo, useState } from 'react';

import { getSession } from '@/services/auth';
import { getCart } from '@/services/cart';
import { getGroupTab } from '@/services/groupTab';
import { getNotifications } from '@/services/profile';
import { getDineSession, syncMovedTable } from '@/services/venue';

import { AppContext } from './appContext';

/**
 * Holds the app-wide state the header, bottom nav and sticky bars need.
 * Pages still load their own data with useApi; after a mutation they call the matching refresh*.
 */
export default function AppProvider({ children }) {
  const [session, setSession] = useState(null);
  const [dine, setDine] = useState(null);
  const [cart, setCart] = useState(null);
  const [tab, setTab] = useState(null);
  const [unread, setUnread] = useState(0);
  const [ready, setReady] = useState(false);

  const refreshSession = useCallback(() => getSession().then((s) => (setSession(s), s)), []);
  const refreshDine = useCallback(() => getDineSession().then((d) => (setDine(d), d)), []);
  const refreshCart = useCallback(() => getCart().then((c) => (setCart(c), c)), []);
  const refreshTab = useCallback(() => getGroupTab().then((t) => (setTab(t), t)), []);
  const refreshUnread = useCallback(
    () => getNotifications().then((list) => (setUnread(list.filter((n) => !n.read).length), list)),
    [],
  );
  const refreshAll = useCallback(
    () =>
      Promise.all([refreshSession(), refreshDine(), refreshCart(), refreshTab(), refreshUnread()]),
    [refreshSession, refreshDine, refreshCart, refreshTab, refreshUnread],
  );

  useEffect(() => {
    refreshAll().finally(() => setReady(true));
  }, [refreshAll]);

  // Staff can move a seated party to another table; pick that up once we know who you are.
  const signedIn = Boolean(session?.signedIn);
  useEffect(() => {
    if (!signedIn) return;
    syncMovedTable()
      .then((moved) => moved && refreshDine())
      .catch(() => {});
  }, [signedIn, refreshDine]);

  // While a Group Tab is open, poll so new members and their orders show up
  // (not while the page is hidden; coming back refreshes straight away).
  const tabOpen = tab && tab.status !== 'settled';
  useEffect(() => {
    if (!tabOpen) return undefined;
    const poll = () => document.visibilityState === 'visible' && refreshTab();
    const id = setInterval(poll, 4000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [tabOpen, refreshTab]);

  const value = useMemo(
    () => ({
      ready,
      session,
      user: session?.user || null,
      signedIn: Boolean(session?.signedIn),
      guest: Boolean(session?.guest),
      onboarded: Boolean(session?.onboarded),
      dine: dine?.session || null,
      venue: dine?.venue || null,
      table: dine?.session?.table || null,
      cart,
      cartCount: cart?.count || 0,
      setCart,
      tab,
      setTab,
      unread,
      refreshSession,
      refreshDine,
      refreshCart,
      refreshTab,
      refreshUnread,
      refreshAll,
    }),
    [
      ready,
      session,
      dine,
      cart,
      tab,
      unread,
      refreshSession,
      refreshDine,
      refreshCart,
      refreshTab,
      refreshUnread,
      refreshAll,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
