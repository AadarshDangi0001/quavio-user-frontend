import {
  ArrowRight,
  Bell,
  CircleCheck,
  Copy,
  Droplet,
  Hand,
  MessageSquare,
  ScanQrCode,
  Sparkles,
  UtensilsCrossed,
  Wifi,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Badge,
  Button,
  Chip,
  IconBubble,
  ListRow,
  Note,
  RoundStepper,
  Sheet,
  TextArea,
  VegMark,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { filterOptions } from '@/mocks/data/menu';
import { countFilters } from '@/services/menu';
import { visitOrders } from '@/services/orders';
import {
  getServiceTypes,
  getTableAvailability,
  hasPendingTableChangeRequest,
  requestService,
  requestTableChange,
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
                  {o.price ? ` (+₹${o.price})` : ''}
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
    ['diet', 'Dietary preferences', 'Show only items matching your diet.'],
    ['attributes', 'Quick attributes', 'Optional refinements.'],
  ];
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
            {filterOptions[key].map((o) => (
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

/** "Table T-04 ▾" — see your current table; switching needs a fresh QR scan once you've ordered. */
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
      {open && <TableSwitcher key={venue.id} restaurantId={venue.id} onClose={onClose} />}
    </Sheet>
  );
}

const tableState = {
  available: { label: 'Free', tone: 'mint' },
  occupied: { label: 'Occupied', tone: 'amber' },
  unavailable: { label: 'Unavailable', tone: 'grey' },
};

function TableSwitcher({ restaurantId, onClose }) {
  const navigate = useNavigate();
  const { table, dine, signedIn } = useApp();
  const { data, error, reload } = useApi(() => getTableAvailability(restaurantId), [restaurantId]);
  const { data: orders } = useApi(() => visitOrders(), []);
  const [selected, setSelected] = useState(false);
  const [requested, setRequested] = useState(() => hasPendingTableChangeRequest(dine?.tableId));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(reload, 15000);
    return () => window.clearInterval(timer);
  }, [reload]);

  if (error)
    return (
      <Note>
        Couldn’t load your table.{' '}
        <button type="button" className="underline" onClick={reload}>
          Retry
        </button>
      </Note>
    );
  if (!data) return <p role="status">Checking availability…</p>;

  const current = data.find(({ tableId }) => String(tableId) === String(dine?.tableId));
  const state = tableState[current?.status] || tableState.unavailable;
  const details = [
    current?.section,
    current?.capacity ? `${current.capacity} seats` : null,
    state.label === 'Free' ? 'Available' : state.label,
  ]
    .filter(Boolean)
    .join(' · ');

  const hasOrdered = (orders || []).some(
    (o) =>
      String(o.tableId) === String(dine?.tableId) && !['completed', 'cancelled'].includes(o.status),
  );

  const scanQr = () => {
    onClose();
    navigate('/scan');
  };

  const confirm = async () => {
    if (!hasOrdered || !selected || requested || busy) return onClose();
    if (!signedIn) {
      onClose();
      return navigate(`/login?next=${encodeURIComponent('/menu')}`);
    }
    setBusy(true);
    try {
      await requestTableChange();
      setRequested(true);
      setSelected(false);
      notify('Staff notified · they’ll come move you shortly');
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between rounded-14 border border-line bg-mint-2 px-4 py-3.5">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-16 font-semibold text-ink-1">Table {table}</span>
          {details && <span className="truncate t-caption text-ink-3">{details}</span>}
        </span>
        <Badge tone={state.tone}>{state.label}</Badge>
      </div>

      {hasOrdered ? (
        <button
          type="button"
          aria-pressed={selected}
          onClick={requested || busy ? undefined : () => setSelected((s) => !s)}
          disabled={busy || requested}
          className={cn(
            'flex w-full items-start gap-3 rounded-14 border px-4 py-3.5 text-left transition-colors disabled:cursor-default',
            requested
              ? 'border-brand bg-mint-2'
              : selected
                ? 'border-[1.5px] border-brand bg-white ring-2 ring-brand/15'
                : 'border-dashed border-line hover:border-brand/40',
          )}
        >
          <IconBubble
            icon={requested ? CircleCheck : Hand}
            tone={requested ? 'mint' : 'sand'}
            size={38}
            className="rounded-12"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-15 font-semibold text-ink-1">
              {requested ? 'Request Sent' : 'Request for Table Change'}
            </span>
            <span className="t-caption text-ink-3">
              {requested
                ? 'A staff member will come help you move tables'
                : 'Tap to confirm and ask staff to move you'}
            </span>
          </span>
        </button>
      ) : (
        <ListRow
          icon={ScanQrCode}
          label="Scan a Different Table QR"
          description="Point your camera at any table’s QR code"
          onClick={scanQr}
          className="rounded-14 border border-dashed border-line"
        />
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="white" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={confirm} loading={busy}>
          {requested ? 'Done' : hasOrdered && selected ? 'Send Request' : 'Confirm Table'}
        </Button>
      </div>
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
