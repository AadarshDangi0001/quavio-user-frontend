import { Download, Filter, Minus, Plus, Repeat, Star, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import RequireAuth from '@/components/layout/RequireAuth';
import {
  Badge,
  Button,
  Card,
  Chip,
  ConfirmSheet,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  Img,
  KeyValue,
  Sheet,
  Skeleton,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useCartActions } from '@/hooks/useCartActions';
import {
  clearUsual,
  getFavourites,
  getOrderHistory,
  getReceipt,
  getUsuals,
  removeFavourite,
  updateUsual,
} from '@/services/profile';
import { cn } from '@/utils/cx';
import { date, money, time } from '@/utils/format';
import { notify } from '@/utils/notify';

const m2 = (v) => money(v, { decimals: true });

/** Re-add a list of { itemId, qty } to the cart — needs a table. */
function useReorder() {
  const navigate = useNavigate();
  const { dine } = useApp();
  const { add } = useCartActions();
  return async (lines) => {
    if (!dine) {
      notify('Scan your table QR first, then reorder', { tone: 'error' });
      return navigate('/scan?next=/cart');
    }
    let added = 0;
    for (const l of lines.filter((x) => x.itemId)) {
      if (await add({ id: l.itemId, name: l.name }, { qty: l.qty, silent: true })) added += 1;
    }
    notify(added ? 'Added to your cart' : 'These items aren’t on this restaurant’s menu');
    if (added) navigate('/cart');
  };
}

/** 06 · Your Usual. */
export function UsualPage() {
  const { data, error, reload, setData } = useApi(() => getUsuals(), []);
  const [edit, setEdit] = useState(null);
  const [clear, setClear] = useState(null);
  const reorder = useReorder();
  return (
    <RequireAuth title="Your Usual">
      <Page>
        <PageHeader
          title="Your Usual"
          subtitle="One-tap reordering of learned repeat profiles"
          fallback="/profile"
          border
        />
        <div className="flex flex-col gap-4 px-4 pt-4">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data ? (
            <Skeleton className="h-48" />
          ) : !data.length ? (
            <EmptyState icon={Repeat} title="No usuals yet">
              Order the same things a couple of times and we’ll save them here for one-tap
              reordering.
            </EmptyState>
          ) : (
            data.map((u, i) =>
              i === 0 ? (
                <div key={u.id} className="rounded-20 border-[1.5px] border-brand bg-mint p-4">
                  <div className="flex items-start justify-between">
                    <span>
                      <span className="block text-20 font-semibold text-brand">{u.venue}</span>
                      <span className="text-12 text-ink-2">Last updated: {u.updated}</span>
                    </span>
                    <Badge tone="brand" className="text-10">
                      {u.match}% MATCH
                    </Badge>
                  </div>
                  <ul className="mt-4 flex flex-col gap-1.5 text-15">
                    {u.items.map((it) => (
                      <li key={it.name}>
                        {it.name} <span className="font-bold text-brand">×{it.qty}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Button variant="outline" onClick={() => setClear(u)}>
                      Clear Usual
                    </Button>
                    <Button onClick={() => setEdit(u)}>Edit Usual</Button>
                  </div>
                  <Button
                    block
                    variant="white"
                    icon={Repeat}
                    className="mt-3"
                    onClick={() => reorder(u.items)}
                  >
                    Reorder now
                  </Button>
                </div>
              ) : (
                <Card key={u.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-18 font-semibold">{u.venue}</span>
                    <span className="text-12 text-ink-2">{u.repeat}</span>
                  </div>
                  <p className="mt-2 text-14 text-ink-2">
                    {u.items.map((it) => `${it.name} ×${it.qty}`).join(', ')}
                  </p>
                </Card>
              ),
            )
          )}
        </div>
        {edit && <EditUsualSheet usual={edit} onClose={() => setEdit(null)} onSaved={setData} />}
        <ConfirmSheet
          open={Boolean(clear)}
          onClose={() => setClear(null)}
          icon={Trash2}
          title="Clear this usual?"
          confirmLabel="Clear Usual"
          onConfirm={async () => {
            setData(await clearUsual(clear.id));
            setClear(null);
            notify('Usual cleared');
          }}
        >
          We’ll stop suggesting {clear?.venue}’s usual order. It’ll come back if you order it again.
        </ConfirmSheet>
      </Page>
    </RequireAuth>
  );
}

function EditUsualSheet({ usual, onClose, onSaved }) {
  const [items, setItems] = useState(usual.items);
  return (
    <Sheet
      open
      onClose={onClose}
      title="Edit Usual"
      subtitle={usual.venue}
      footer={
        <Button
          block
          onClick={async () => {
            onSaved(await updateUsual(usual.id, items));
            notify('Usual updated');
            onClose();
          }}
        >
          Save usual
        </Button>
      }
    >
      <div className="flex flex-col divide-y divide-line">
        {items.map((it, i) => (
          <div key={it.name} className="flex items-center gap-3 py-3">
            {it.image && <Img src={it.image} className="size-10 rounded-8" />}
            <span className={cn('flex-1 text-15', !it.qty && 'text-ink-3 line-through')}>
              {it.name}
            </span>
            <IconButton
              icon={Minus}
              label="Less"
              tone="outline"
              size={32}
              onClick={() =>
                setItems(items.map((x, j) => (j === i ? { ...x, qty: Math.max(0, x.qty - 1) } : x)))
              }
            />
            <span className="w-5 text-center font-semibold">{it.qty}</span>
            <IconButton
              icon={Plus}
              label="More"
              tone="outline"
              size={32}
              onClick={() =>
                setItems(items.map((x, j) => (j === i ? { ...x, qty: x.qty + 1 } : x)))
              }
            />
          </div>
        ))}
      </div>
    </Sheet>
  );
}

/** 07 · Your Favourites. */
export function FavouritesPage() {
  const { data, error, reload, setData } = useApi(() => getFavourites(), []);
  const [tab, setTab] = useState('venues');
  const { dine } = useApp();
  return (
    <RequireAuth title="Your Favourites">
      <Page>
        <PageHeader title="Your Favourites" fallback="/profile" border />
        <div className="flex flex-col gap-5 px-4 pt-4">
          <div className="flex gap-2">
            <Chip
              variant="mint"
              selected={tab === 'venues'}
              onClick={() => setTab('venues')}
              icon={null}
            >
              Cafés & Venues
            </Chip>
            <Chip
              variant="mint"
              selected={tab === 'dishes'}
              onClick={() => setTab('dishes')}
              icon={null}
            >
              Dishes & Drinks
            </Chip>
          </div>
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data ? (
            <Skeleton className="h-60" />
          ) : tab === 'venues' ? (
            <section className="flex flex-col gap-3">
              <h2 className="t-overline text-15 text-ink-1">Saved venues</h2>
              {data.venues.length ? (
                data.venues.map((v) => (
                  <Card key={v.id} className="overflow-hidden">
                    <Img src={v.image} className="h-[140px]" />
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-20 font-semibold text-brand">{v.name}</h3>
                        <span className="flex items-center gap-1 text-14 font-semibold">
                          <Star size={14} className="text-gold" /> {v.rating}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-13 text-ink-2">{v.about}</p>
                      <div className="mt-3 flex gap-2">
                        <Button className="flex-1" to={dine ? '/menu' : '/venue'}>
                          Browse Menu
                        </Button>
                        <IconButton
                          icon={X}
                          label={`Remove ${v.name}`}
                          tone="outline"
                          size={48}
                          className="rounded-12"
                          onClick={async () => setData(await removeFavourite('venue', v.id))}
                        />
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <EmptyState icon={Star} title="No saved venues" />
              )}
            </section>
          ) : null}
          {data && (tab === 'dishes' || tab === 'venues') && (
            <section className="flex flex-col gap-3">
              <h2 className="t-overline text-15 text-ink-1">Your starred dishes</h2>
              {data.dishes.length ? (
                data.dishes.map((d) => (
                  <Card key={d.itemId} className="flex items-center gap-3 p-3">
                    <Link
                      to={`/menu/item/${d.itemId}`}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <Img src={d.image} className="size-[60px] rounded-12" />
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between text-16 font-medium">
                          {d.name} <span className="font-semibold">{money(d.price)}</span>
                        </span>
                        <span className="block truncate text-13 text-ink-2">{d.about}</span>
                      </span>
                    </Link>
                    {tab === 'dishes' && (
                      <IconButton
                        icon={X}
                        label={`Remove ${d.name}`}
                        size={32}
                        onClick={async () => setData(await removeFavourite('dish', d.itemId))}
                      />
                    )}
                  </Card>
                ))
              ) : (
                <EmptyState icon={Star} title="No starred dishes">
                  Tap the heart on any dish to save it here.
                </EmptyState>
              )}
            </section>
          )}
        </div>
      </Page>
    </RequireAuth>
  );
}

/** 08 · Your History (recent visits). */
export function HistoryPage() {
  const { data, error, reload } = useApi(() => getOrderHistory(), []);
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const reorder = useReorder();
  const list = (data || []).filter(
    (h) =>
      filter === 'all' ||
      (filter === 'month'
        ? now - new Date(h.at) < 31 * 864e5
        : filter === 'year'
          ? now - new Date(h.at) < 366 * 864e5
          : h.venue === filter),
  );
  return (
    <RequireAuth title="Your History">
      <Page>
        <PageHeader
          title="Your History"
          fallback="/profile"
          border
          actions={
            <IconButton
              icon={Filter}
              label="Filter history"
              tone="outline"
              className={cn('border-brand text-brand', filter !== 'all' && 'bg-mint')}
              onClick={() => setOpen(true)}
            />
          }
        />
        <div className="flex flex-col gap-4 px-4 pt-3">
          <h2 className="t-overline text-15 text-ink-1">Recent visits</h2>
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data ? (
            <Skeleton className="h-40" />
          ) : !list.length ? (
            <EmptyState icon={Repeat} title="No visits found" />
          ) : (
            list.map((h) => (
              <Card key={h.id} className="p-4">
                <div className="flex items-start justify-between border-b border-line pb-3">
                  <span>
                    <span className="block text-18 font-semibold text-brand">{h.venue}</span>
                    <span className="text-12 text-ink-2">
                      Table {h.table} · {date(h.at)}
                    </span>
                  </span>
                  <Badge tone="mint">PAID</Badge>
                </div>
                <p className="mt-3 text-14 text-ink-1">
                  {h.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                </p>
                <p className="mt-1 text-14 font-semibold">Total Paid: {m2(h.total)}</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Button variant="outline" to={`/receipt/${h.id}`}>
                    View Receipt
                  </Button>
                  <Button onClick={() => reorder(h.items)}>Reorder Now</Button>
                </div>
              </Card>
            ))
          )}
        </div>
        <Sheet open={open} onClose={() => setOpen(false)} title="Filter history">
          <div className="flex flex-wrap gap-2">
            {[
              ['all', 'All visits'],
              ['month', 'Last 30 days'],
              ['year', 'Last 12 months'],
              ...[...new Set((data || []).map((h) => h.venue))].map((v) => [v, v]),
            ].map(([v, l]) => (
              <Chip
                key={v}
                selected={filter === v}
                onClick={() => {
                  setFilter(v);
                  setOpen(false);
                }}
              >
                {l}
              </Chip>
            ))}
          </div>
        </Sheet>
      </Page>
    </RequireAuth>
  );
}

/** 13 · Final Receipt. */
export function ReceiptPage() {
  const { id } = useParams();
  const { data: r, error, reload } = useApi(() => getReceipt(id), [id]);
  return (
    <Page
      footer={
        <Button block size="lg" icon={Download} onClick={() => window.print()}>
          Download PDF Receipt
        </Button>
      }
    >
      <PageHeader
        title="Your Receipt"
        subtitle={r ? `Paid successfully at ${r.venue}` : ''}
        fallback="/profile/history"
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !r ? (
        <Skeleton className="mx-4 h-80" />
      ) : (
        <div className="flex flex-col gap-4 px-4">
          <div className="flex flex-col items-center gap-2 rounded-20 bg-mint p-6 text-center">
            <span className="text-32 font-bold text-brand">{m2(r.total)}</span>
            <span className="rounded-full bg-brand px-3 py-0.5 text-11 font-semibold text-white uppercase">
              {r.paidVia ? `Paid via ${r.paidVia}` : 'Paid'}
            </span>
            <span className="text-13 text-ink-2">
              {new Date(r.at).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}{' '}
              · {time(r.at)}
            </span>
          </div>
          <Card className="p-4">
            <h2 className="t-overline text-brand">Order summary</h2>
            <ul className="mt-3 flex flex-col gap-2.5">
              {r.items.map((i) => (
                <li key={`${i.name}-${i.price}`} className="flex justify-between text-15">
                  <span>
                    {i.name} <span className="font-semibold text-brand">×{i.qty}</span>
                  </span>
                  <span>{m2(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <Divider className="my-4" />
            <div className="flex flex-col gap-2 text-13">
              <KeyValue label="Subtotal" value={m2(r.subtotal)} className="text-13" />
              {r.discount && (
                <KeyValue
                  label={`Discount (${r.discount.code})`}
                  value={m2(-r.discount.amount)}
                  tone="green"
                  className="text-13"
                />
              )}
              {r.card && (
                <KeyValue
                  label="Quavio Card"
                  value={m2(-r.card.amount)}
                  tone="green"
                  className="text-13"
                />
              )}
              {r.taxes > 0 && (
                <KeyValue
                  label={`GST${r.gstRate ? ` (${r.gstRate}%)` : ''}`}
                  value={m2(r.taxes)}
                  className="text-13"
                />
              )}
              <KeyValue
                label="Grand Total"
                value={m2(r.total)}
                strong
                className="text-16 [&>span:last-child]:text-brand"
              />
            </div>
          </Card>
          <p className="text-center text-12 text-ink-3">
            Receipt #{r.id} · Table {r.table}
          </p>
        </div>
      )}
    </Page>
  );
}
