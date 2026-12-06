import { useCallback, useEffect, useState } from 'react';

/**
 * useApi — load data from a service function.
 *
 *   const { data, loading, error, reload, setData } = useApi(() => getBills({ status }), [status]);
 *
 * - `deps` works like useEffect deps: when they change the request runs again.
 * - Old data stays on screen while a new request is in flight (no flicker).
 * - `setData` lets a page update the result optimistically after a mutation.
 */
export function useApi(fn, deps = [], { initial = null, skip = false } = {}) {
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify([deps, nonce]);
  const [state, setState] = useState({ key: null, data: initial, error: null });

  useEffect(() => {
    if (skip) return undefined;
    let live = true;
    Promise.resolve()
      .then(fn)
      .then(
        (data) => live && setState({ key, data, error: null }),
        (error) => live && setState((s) => ({ ...s, key, error })),
      );
    return () => {
      live = false;
    };
    // `fn` is re-created every render; the request is keyed by `deps` instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, skip]);

  const setData = useCallback(
    (v) => setState((s) => ({ ...s, data: typeof v === 'function' ? v(s.data) : v })),
    [],
  );
  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data: state.data,
    loading: !skip && state.key !== key,
    error: state.error,
    reload,
    setData,
  };
}

/**
 * useAction — wrap a mutation with a pending flag.
 *   const [save, saving] = useAction(updateVenue);
 */
export function useAction(fn) {
  const [pending, setPending] = useState(false);
  const run = useCallback(
    async (...args) => {
      setPending(true);
      try {
        return await fn(...args);
      } finally {
        setPending(false);
      }
    },
    [fn],
  );
  return [run, pending];
}
