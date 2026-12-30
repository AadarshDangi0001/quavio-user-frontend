import { HandPlatter } from 'lucide-react';

import { Page, PageHeader } from '@/components/layout/Page';
import RequireTable from '@/components/layout/RequireTable';
import {
  Badge,
  Button,
  Divider,
  EmptyState,
  ErrorState,
  KeyValue,
  Skeleton,
  VegMark,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useTicker } from '@/hooks/useCountdown';
import { getTableOrders } from '@/services/orders';
import { money, time } from '@/utils/format';

const ORDINAL = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

/** Number and time of the current order. */
function OrderSummary({ order }) {
  return (
    <div className="flex items-center justify-between rounded-16 bg-mint-2 p-4">
      <h2 className="text-18 font-medium text-brand">Order #{order.number}</h2>
      <span className="text-12 text-ink-2">Placed at {time(order.placedAt)}</span>
    </div>
  );
}

function Orders() {
  const { venue } = useApp();
  const tick = useTicker(8000);
  const { data: orders, error, reload } = useApi(() => getTableOrders(), [tick]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!orders) return <Skeleton className="mx-4 h-60" />;
  if (!orders.length)
    return (
      <EmptyState
        icon={HandPlatter}
        title="No orders yet"
        className="flex-1 justify-center"
        action={<Button to="/menu">Browse menu</Button>}
      >
        Orders you place at this table show up here.
      </EmptyState>
    );

  const live = orders.filter((o) => !o.cancelled);
  const active =
    [...live].reverse().find((o) => o.status !== 'delivered') || live.at(-1) || orders.at(-1);
  const subtotal = live.reduce((a, o) => a + o.subtotal, 0);
  const discount = live.reduce((a, o) => a + (o.coupon?.amount || 0), 0);
  // GST: the bill's when it exists, otherwise the restaurant's rate on what's ordered.
  const rate = venue?.gstRate || 0;
  const gst = live.reduce(
    (a, o) =>
      a + (o.bill ? o.bill.gst : Math.round((o.subtotal - (o.coupon?.amount || 0)) * rate) / 100),
    0,
  );
  return (
    <div className="flex flex-col gap-4 px-4">
      <OrderSummary order={active} />
      {orders.map((o, idx) => (
        <section key={o.id} className="rounded-16 border border-line p-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-16 font-medium text-ink-1">
              {ORDINAL[idx] || `#${idx + 1}`} Order · {time(o.placedAt).replace(/ (AM|PM)/, '')}
            </h3>
            <span className="flex items-center gap-2">
              {o.payMode === 'group' && <Badge tone="blue">Group Tab</Badge>}
              <Badge tone="mint">{o.count} items</Badge>
            </span>
          </div>
          <ul className="flex flex-col">
            {o.lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <VegMark type={l.veg} size={14} />
                <span className="min-w-0 flex-1">
                  <span className="text-15 text-ink-1">{l.name}</span>{' '}
                  <span className="text-12 text-ink-3">×{l.qty}</span>
                  {l.options?.length > 0 && (
                    <span className="block truncate text-12 text-ink-3">
                      {l.options.map((x) => x.label).join(', ')}
                    </span>
                  )}
                  {l.note && (
                    <span className="block truncate text-12 text-ink-3 italic">“{l.note}”</span>
                  )}
                </span>
                {l.status === 'cancelled' && <Badge tone="red">Cancelled</Badge>}
                <span className="w-14 text-right text-15 font-medium">
                  {money(l.unitPrice * l.qty)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="flex flex-col gap-2 px-1 pt-2">
        <KeyValue label="Subtotal" value={money(subtotal, { decimals: true })} />
        {discount > 0 && (
          <KeyValue label="Coupon" value={money(-discount, { decimals: true })} tone="green" />
        )}
        {gst > 0 && <KeyValue label="GST" value={money(gst, { decimals: true })} />}
        <Divider className="my-1" />
        <KeyValue
          label="Total Amount"
          value={money(subtotal - discount + gst, { decimals: true })}
          strong
          className="text-18"
        />
      </div>
      {[...new Set(live.map((o) => o.groupTabId).filter(Boolean))].map((id) => (
        <Button key={id} variant="outline" to={`/group-tab/bill/${id}`} className="mt-2">
          View group bill
        </Button>
      ))}
      <Button variant="outline" to="/bill" className="mt-2">
        View bill
      </Button>
    </div>
  );
}

/** 12 · Orders — every round you ordered at this table. */
export default function OrdersPage() {
  return (
    <RequireTable title="Orders">
      <Page nav>
        <PageHeader title="Orders" />
        <Orders />
      </Page>
    </RequireTable>
  );
}
