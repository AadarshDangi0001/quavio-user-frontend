import { useCallback, useState } from 'react';

/**
 * useForm — tiny form state helper for settings pages.
 *   const form = useForm(initial);
 *   form.values.name · form.set('name', v) · form.bind('name') · form.dirty · form.reset(next)
 */
export function useForm(initial) {
  const [base, setBase] = useState(initial);
  const [values, setValues] = useState(initial);
  const set = useCallback(
    (key, value) =>
      setValues((v) => ({ ...v, [key]: typeof value === 'function' ? value(v[key]) : value })),
    [],
  );
  const bind = (key) => ({
    value: values?.[key] ?? '',
    onChange: (e) =>
      set(key, e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e),
  });
  const reset = useCallback((next) => {
    setBase(next);
    setValues(next);
  }, []);
  const dirty = JSON.stringify(base) !== JSON.stringify(values);
  return { values, setValues, set, bind, reset, dirty, discard: () => setValues(base) };
}
