import {
  ArrowRight,
  Bell,
  CircleCheck,
  Copy,
  Droplet,
  Hand,
  MessageSquare,
  Sparkles,
  UtensilsCrossed,
  Wifi,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button, Chip, Note, RoundStepper, Sheet, TextArea, VegMark } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { filterOptions } from '@/mocks/data/menu';
import { countFilters } from '@/services/menu';
import {
  changeTable,
  getServiceTypes,
  getTableAvailability,
  requestService,
  SERVICE_TYPES,
} from '@/services/venue';
import { cn } from '@/utils/cx';
import { money } from '@/utils/format';
import { notify } from '@/utils/notify';

import { defaultPicks, picksToOptions } from './picks';

/**
 * 09 · Customise sheet — modify, portion, spice, add-ons, instructions, quantity.
 * `item` must include `groups` (from getItem). Calls onAdd({ qty, options, note }).
 */
export function CustomiseSheet({ item, open, onClose, onAdd, line }) {
  const [picks, setPicks] = useState(() => {
    const initial = defaultPicks(item?.groups);
    if (line) {
      for (const group of item.groups) {
        const selected = group.options.filter((option) =>
          line.options.some((o) => o.group === group.id && o.id === option.id),
        );
        if (selected.length) initial[group.id] = selected.map((option) => option.id);
      }
    }
    return initial;
  });
  const [qty, setQty] = useState(line?.qty ?? 1);
  const [note, setNote] = useState(line?.note ?? '');
  const [busy, setBusy] = useState(false);
  if (!item) return null;
  const options = picksToOptions(item.groups, picks);
  const unit = item.price + options.reduce((a, o) => a + o.price, 0);

  const toggle = (g, id) =>
    setPicks((p) => {
      const cur = p[g.id] || [];
      if (g.type === 'single') return { ...p, [g.id]: [id] };
      // "Less spicy" and "Extra spicy" can't both be on.
      const clash = { 'less-spicy': 'extra-spicy', 'extra-spicy': 'less-spicy' }[id];
      const next = cur.includes(id)
        ? cur.filter((x) => x !== id)
        : [...cur.filter((x) => x !== clash), id];
      return { ...p, [g.id]: next };
    });

  const submit = async () => {
    setBusy(true);
    try {
      await onAdd({ qty, options, note: note.trim() });
      onClose();
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={`Customise ${item.name}`}
      footer={
        <div className="flex items-center gap-5 border-t border-line pt-4">
          <RoundStepper value={qty} onChange={setQty} />
          <Button className="flex-1" onClick={submit} loading={busy}>
            {line ? 'Update Cart' : 'Add to Cart'} - {money(unit * qty)}
          </Button>
        </div>
      }
    >
      <div className="flex items-center gap-2.5">
        <VegMark type={item.veg} size={18} />
        <h2 className="text-24 font-medium text-ink-1">{item.name}</h2>
      </div>
      <p className="mt-2 border-b border-line pb-4 text-14 text-ink-2">{item.short}</p>
      {item.groups.map((g) => (
        <section key={g.id} className="border-b border-line py-4">
          <h3 className="t-overline text-brand">{g.id === 'portion' ? 'Portion size' : g.title}</h3>
          {g.hint && <p className="mt-1 text-13 text-ink-2">{g.hint}</p>}
          {g.style === 'rows' ? (
            <div className="mt-3 flex flex-col gap-2">
              {g.options.map((o) => {
                const on = picks[g.id]?.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(g, o.id)}
                    className={cn(
                      'flex h-11 items-center justify-between rounded-8 border px-3.5 text-14',
                      on ? 'border-brand bg-mint text-brand' : 'border-line text-ink-1',
                    )}
                  >
                    {o.label}
                    <span className={on ? 'text-brand' : 'text-ink-3'}>+₹{o.price}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {g.options.map((o) => (
                <Chip
                  key={o.id}
                  variant="soft"
                  selected={picks[g.id]?.includes(o.id)}
                  onClick={() => toggle(g, o.id)}
                >
                  {o.label}
                  {g.id === 'portion'
                    ? ` · ${money(item.price + o.price)}`
                    : o.price
                      ? ` (+₹${o.price})`
                      : ''}
                </Chip>
              ))}
            </div>
          )}
        </section>
      ))}
      <section className="py-4">
        <h3 className="t-overline text-brand">Special instructions</h3>
        <TextArea
          className="mt-3"
          rows={2}
          placeholder="Any specific requests for the kitchen, e.g. no onion…"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 140))}
          aria-label="Special instructions"
        />
      </section>
    </Sheet>
  );
}

/** 07 · Filter the menu. */
export function FilterSheet({ open, onClose, value = {}, onApply }) {
  const [f, setF] = useState(value);
  const toggle = (key, v) =>
    setF((s) => ({
      ...s,
      [key]: s[key]?.includes(v) ? s[key].filter((x) => x !== v) : [...(s[key] || []), v],
    }));
  const groups = [
    // Dietary preferences hidden for now.
    // ['diet', 'Dietary preferences', 'Show only items matching your diet.'],
    ['attributes', 'Quick attributes', 'Optional refinements.'],
  ];
  // "Available Now" and "Under ₹500" hidden for now.
  const HIDDEN_ATTRIBUTES = ['Available Now', 'Under ₹500'];
  const n = countFilters(f);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter the menu"
      subtitle="Show only what fits your dining style."
      headerAside={
        <button
          type="button"
          onClick={() => setF({})}
          className="mt-1 text-15 text-brand underline"
        >
          Clear All
        </button>
      }
      footer={
        <>
          <p className="text-14 text-ink-2">
            {n ? `${n} filter${n === 1 ? '' : 's'} applied` : 'No filters applied'}
          </p>
          <Button
            block
            onClick={() => {
              onApply(f);
              onClose();
            }}
          >
            Apply Filter
          </Button>
          <button type="button" onClick={onClose} className="h-9 text-15 text-ink-2 underline">
            CANCEL
          </button>
        </>
      }
    >
      {groups.map(([key, title, hint]) => (
        <section key={key} className="border-t border-line py-5 first:border-0 first:pt-1">
          <h3 className="t-overline text-brand">{title}</h3>
          <p className="mt-1 text-13 text-ink-2">{hint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {filterOptions[key]
              .filter((o) => !HIDDEN_ATTRIBUTES.includes(o))
              .map((o) => (
                <Chip
                  key={o}
                  variant="soft"
                  selected={f[key]?.includes(o)}
                  onClick={() => toggle(key, o)}
                >
                  {o}
                </Chip>
              ))}
          </div>
        </section>
      ))}
    </Sheet>
  );
}

const SERVICE_ICONS = {
  waiter: Bell,
  water: Droplet,
  cutlery: UtensilsCrossed,
  napkins: Sparkles,
  clean: Hand,
  other: MessageSquare,
};

/** 11 · Request Service. */
export function RequestServiceSheet({ open, onClose }) {
  const { table, signedIn } = useApp();
  const navigate = useNavigate();
  const { data: types } = useApi(() => getServiceTypes(), [], {
    skip: !open,
    initial: SERVICE_TYPES,
  });
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(null);
  // The tile tapped but not sent yet: staff are only called after "Yes, send".
  const [pending, setPending] = useState(null);
  const close = () => {
    setPending(null);
    onClose();
  };
  const send = async (type, text) => {
    if (!signedIn) {
      notify('Sign in to call the staff to your table');
      close();
      return navigate(`/login?next=${encodeURIComponent('/menu')}`);
    }
    setBusy(type);
    try {
      const req = await requestService({ type, note: text });
      setSent(req);
      setNote('');
      setPending(null);
      notify(
        `${(types || SERVICE_TYPES).find((s) => s.id === type)?.title || 'Request'} sent · your waiter is on the way`,
      );
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  };
  return (
    <Sheet open={open} onClose={close} label="Request Service">
      <h2 className="text-28 text-ink-1">Request Service</h2>
      <p className="mt-1 text-15 text-ink-2">How can we help you?</p>
      <span className="mt-3 inline-flex h-7 items-center rounded-full border border-brand bg-mint px-3 text-13 font-semibold text-brand">
        Table {table}
      </span>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {(types || SERVICE_TYPES).map((s) => {
          const Icon = SERVICE_ICONS[s.id] || MessageSquare;
          const done = sent?.type === s.id;
          const picked = pending === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id === 'other') {
                  setPending(null);
                  document.getElementById('service-note')?.focus();
                } else setPending(picked ? null : s.id);
              }}
              aria-pressed={picked}
              disabled={busy === s.id}
              className={cn(
                'flex flex-col items-start gap-2 rounded-16 border p-4 text-left transition-colors',
                picked
                  ? 'border-[1.5px] border-brand bg-white ring-2 ring-brand/15'
                  : done
                    ? 'border-brand bg-mint-2'
                    : 'border-line hover:border-brand/40',
              )}
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-mint text-brand">
                {done ? <CircleCheck size={18} /> : <Icon size={18} strokeWidth={1.75} />}
              </span>
              <span className="mt-1 text-16 font-medium text-ink-1">{s.title}</span>
              <span className="text-12 text-ink-2">{done ? 'Requested · on the way' : s.hint}</span>
            </button>
          );
        })}
      </div>
      {pending && (
        <div
          role="alertdialog"
          aria-label="Confirm request"
          className="mt-4 rounded-16 border border-brand/40 bg-mint-2 p-4"
        >
          <p className="text-15 font-medium text-ink-1">
            Send “{(types || SERVICE_TYPES).find((x) => x.id === pending)?.title}” to Table {table}?
          </p>
          <p className="mt-0.5 text-13 text-ink-2">A staff member will be notified right away.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Button variant="outline" size="sm" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={busy === pending} onClick={() => send(pending)}>
              Yes, send
            </Button>
          </div>
        </div>
      )}
      <div className="mt-6 border-t border-line pt-5">
        <h3 className="text-15 font-semibold text-brand">Need Something Else?</h3>
        <form
          className="mt-3 flex h-14 items-center gap-2 rounded-14 border border-line bg-surface pr-2 pl-4"
          onSubmit={(e) => {
            e.preventDefault();
            send('other', note);
          }}
        >
          <input
            id="service-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Type your request here…"
            className="h-full flex-1 bg-transparent text-15 outline-none"
            aria-label="Your request"
          />
          <button
            type="submit"
            aria-label="Send request"
            disabled={!note.trim() || busy === 'other'}
            className="flex size-9 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40"
          >
            <ArrowRight size={18} />
          </button>
        </form>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-13 text-brand">
          <CircleCheck size={15} aria-hidden /> Your waiter will be notified instantly
        </p>
      </div>
    </Sheet>
  );
}

/** "Table T-04 ▾" — switch to another table at the same venue (missing in design). */
export function TableSheet({ open, onClose }) {
  const { venue } = useApp();
  if (!venue) return null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Your table"
      subtitle={`${venue.name} · moved tables? Pick your new one so orders reach you.`}
    >
      {open && <TableGrid key={venue.id} restaurantId={venue.id} onClose={onClose} />}
      <Note className="mt-5" tone="sand">
        To start at another restaurant, scan the QR on that table.
      </Note>
    </Sheet>
  );
}

const available = {
  label: 'Available',
  style: 'border-[#c7ded9] bg-[#f2f8f7] text-emerald-800',
};
const occupied = {
  label: 'Occupied',
  style: 'border-[#b45309] bg-[#fdf1e1] text-[#b45309]',
};
const unavailable = {
  label: 'Unavailable',
  style: 'border-dashed border-gray-300 bg-gray-100 text-gray-600',
};

function TableGrid({ restaurantId, onClose }) {
  const { table, refreshDine, refreshTab } = useApp();
  const [busy, setBusy] = useState(null);
  const { data, error, reload } = useApi(() => getTableAvailability(restaurantId), [restaurantId]);

  useEffect(() => {
    const timer = window.setInterval(reload, 15000);
    return () => window.clearInterval(timer);
  }, [reload]);

  async function selectTable(label) {
    setBusy(label);
    try {
      await changeTable(label);
      await Promise.all([refreshDine(), refreshTab()]);
      notify(`Moved to Table ${label}`);
      onClose();
    } catch (err) {
      notify(err.message, { tone: 'error' });
      reload();
    } finally {
      setBusy(null);
    }
  }

  if (error)
    return (
      <Note>
        Couldn’t load tables.{' '}
        <button type="button" className="underline" onClick={reload}>
          Retry
        </button>
      </Note>
    );
  if (!data) return <p role="status">Checking availability…</p>;
  if (!data.length) return <Note>No tables listed at this restaurant.</Note>;

  return (
    <div className="grid grid-cols-3 gap-2 min-[380px]:grid-cols-4">
      {data.map(({ tableId, tableNumber, status }) => {
        const label = String(tableNumber);
        const current = label === String(table);
        const state =
          status === 'available' ? available : status === 'occupied' ? occupied : unavailable;
        return (
          <button
            key={tableId}
            type="button"
            aria-current={current || undefined}
            disabled={busy !== null || current || status !== 'available'}
            onClick={() => selectTable(label)}
            className={cn(
              'flex min-h-16 flex-col items-center justify-center rounded-12 border py-2',
              state.style,
              current && status !== 'occupied' && 'ring-2 ring-brand ring-offset-1',
            )}
          >
            <span className="text-16 font-semibold">{label}</span>
            <span className="text-[11px] font-medium">
              {busy === label ? 'Moving…' : state.label}
            </span>
            {current && <span className="text-[10px] font-semibold">Your table</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Venue Wi-Fi details (from the Wifi chip). */
export function WifiSheet({ open, onClose, venue }) {
  if (!venue?.wifi) return null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Wi-Fi"
      subtitle={`Free Wi-Fi for guests at ${venue.name}`}
    >
      <div className="flex flex-col gap-3 rounded-16 bg-mint-2 p-4">
        <div className="flex items-center gap-3">
          <Wifi size={20} className="text-brand" aria-hidden />
          <span className="flex-1">
            <span className="block text-12 text-ink-2">Network</span>
            <span className="text-16 font-semibold">{venue.wifi.name}</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-5" />
          <span className="flex-1">
            <span className="block text-12 text-ink-2">Password</span>
            <span className="font-mono text-16 font-semibold">{venue.wifi.password}</span>
          </span>
          <Button
            size="sm"
            variant="white"
            icon={Copy}
            onClick={() => {
              navigator.clipboard?.writeText(venue.wifi.password);
              notify('Password copied');
            }}
          >
            Copy
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
