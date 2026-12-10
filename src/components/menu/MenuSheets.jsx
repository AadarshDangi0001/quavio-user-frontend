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
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button, Chip, Note, RoundStepper, Sheet, TextArea, VegMark } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { filterOptions } from '@/mocks/data/menu';
import { countFilters } from '@/services/menu';
import { changeTable, getServiceTypes, requestService, SERVICE_TYPES } from '@/services/venue';
import { cn } from '@/utils/cx';
import { money } from '@/utils/format';
import { notify } from '@/utils/notify';

import { defaultPicks, picksToOptions } from './picks';

/**
 * 09 · Customise sheet — modify, portion, spice, add-ons, instructions, quantity.
 * `item` must include `groups` (from getItem). Calls onAdd({ qty, options, note }).
 */
export function CustomiseSheet({ item, open, onClose, onAdd }) {
  const [picks, setPicks] = useState(() => defaultPicks(item?.groups));
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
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
    await onAdd({ qty, options, note: note.trim() });
    setBusy(false);
    onClose();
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
            Add to Cart - {money(unit * qty)}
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
    ['allergens', 'Avoid these allergens', 'We’ll hide items containing these ingredients.'],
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
        `${SERVICE_TYPES.find((s) => s.id === type)?.title || 'Request'} sent · your waiter is on the way`,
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
          const Icon = SERVICE_ICONS[s.id];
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
  const { venue, table, refreshDine, refreshTab } = useApp();
  const [busy, setBusy] = useState(null);
  if (!venue) return null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Your table"
      subtitle={`${venue.name} · moved tables? Pick your new one so orders reach you.`}
    >
      <div className="grid grid-cols-4 gap-2.5">
        {(venue.tables || []).map((t) => (
          <button
            key={t}
            type="button"
            disabled={busy}
            onClick={async () => {
              if (t === table) return onClose();
              setBusy(t);
              try {
                await changeTable(t);
                await Promise.all([refreshDine(), refreshTab()]);
                notify(`Moved to Table ${t}`);
                onClose();
              } catch (err) {
                notify(err.message, { tone: 'error' });
              } finally {
                setBusy(null);
              }
            }}
            className={cn(
              'h-12 rounded-12 border text-15 font-semibold',
              t === table
                ? 'border-brand bg-mint text-brand'
                : 'border-line text-ink-1 hover:border-brand/40',
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <Note className="mt-5" tone="sand">
        To start at another restaurant, scan the QR on that table.
      </Note>
    </Sheet>
  );
}

/** Venue Wi-Fi details (from the Open · Directions · Wifi chips). */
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
