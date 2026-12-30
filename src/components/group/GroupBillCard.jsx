import { Badge, Card, Divider, ErrorState, KeyValue, Skeleton } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { useTicker } from '@/hooks/useCountdown';
import { getTabBill } from '@/services/groupTab';
import { cn } from '@/utils/cx';
import { date, money, time } from '@/utils/format';

const m2 = (v) => money(v, { decimals: true });

const STATUS = {
  settled: { label: 'Paid', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' },
};

const SPLIT_LABEL = {
  together: 'One person paid all',
  individual: 'Each paid their own',
  equal: 'Split equally',
  custom: 'Custom split',
};

function OrderLines({ order }) {
  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-13 font-semibold text-ink-2">
          {order.number != null ? `Order #${order.number} · ` : ''}
          {order.by}
          {order.you ? ' (you)' : ''}
        </h3>
        {!order.served && <Badge tone="mint">Not served yet</Badge>}
      </div>
      <ul className={cn('mt-2 flex flex-col gap-2', !order.served && 'opacity-60')}>
        {order.lines.map((l) => (
          <li key={l.id} className="flex gap-3 text-14">
            <span className="w-6 shrink-0 font-medium text-brand">{l.qty}×</span>
            <span className="min-w-0 flex-1">
              <span className="block">{l.name}</span>
              <span className="block text-11 text-ink-3">
                {[...(l.options || []).map((o) => o.label), `${m2(l.unitPrice)} each`].join(' · ')}
              </span>
            </span>
            <span className="shrink-0 font-medium">{m2(l.unitPrice * l.qty)}</span>
          </li>
        ))}
        {order.discount > 0 && (
          <li className="flex justify-between text-13 text-brand">
            <span>Coupon{order.couponCode ? ` ${order.couponCode}` : ''}</span>
            <span>{m2(-order.discount)}</span>
          </li>
        )}
      </ul>
    </div>
  );
}

function Payments({ bill }) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-line pt-3">
      <h3 className="text-14 font-semibold">
        Group payments{bill.mode ? ` · ${SPLIT_LABEL[bill.mode]}` : ''}
      </h3>
      {!bill.shares.length && (
        <p className="text-12 text-ink-3">The group hasn’t chosen how to split yet.</p>
      )}
      {bill.shares.map((s) => (
        <div key={s.id} className="flex items-center gap-3 text-14">
          <span className="min-w-0 flex-1">
            <span className="block">{s.name}</span>
            <span className="block text-12 text-ink-3">
              {s.status === 'paid'
                ? `${s.method} · ${date(s.paidAt)} ${time(s.paidAt)}`
                : s.status === 'covered'
                  ? 'Covered by the host'
                  : 'Not paid yet'}
            </span>
          </span>
          <span className={s.status === 'covered' ? 'text-ink-3 line-through' : 'font-medium'}>
            {m2(s.amount)}
          </span>
        </div>
      ))}
      {bill.paidByMethod.map((p) => (
        <KeyValue key={p.method} label={`Paid by ${p.method}`} value={m2(p.amount)} />
      ))}
      {bill.shares.length > 0 && bill.stillToPay > 0 && (
        <KeyValue label="Still to pay" value={m2(bill.stillToPay)} />
      )}
    </div>
  );
}

/** The whole Group Tab as one bill, laid out like the restaurant's Group bill. */
export default function GroupBillCard({ tabId }) {
  const tick = useTicker(5000);
  const { data: bill, error, reload } = useApi(() => getTabBill(tabId), [tabId, tick]);
  if (!bill) {
    if (error) return <ErrorState error={error} onRetry={reload} />;
    return <Skeleton className="h-80" />;
  }
  const t = bill.totals;
  const status = STATUS[bill.status] || { label: 'Unpaid', tone: 'red' };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <span className="min-w-0">
          <span className="block text-16 font-semibold text-brand">{bill.venueName}</span>
          <span className="block text-12 text-ink-2">
            Group Tab bill · “{bill.name}” · Table {bill.table}
          </span>
          <span className="block text-12 text-ink-3">
            {date(bill.at)} · {time(bill.at)}
          </span>
          {bill.billNumber && (
            <span className="block text-12 break-all text-ink-3">{bill.billNumber}</span>
          )}
        </span>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <div className="divide-y divide-line">
        {bill.orders.map((o) => (
          <OrderLines key={o.id} order={o} />
        ))}
      </div>
      <div className="flex flex-col gap-2.5 border-t border-line py-3">
        <KeyValue label="Subtotal" value={m2(t.subtotal)} />
        {t.cgst + t.sgst > 0 && (
          <>
            <KeyValue label={`CGST ${t.gstRate / 2}%`} value={m2(t.cgst)} />
            <KeyValue label={`SGST ${t.gstRate / 2}%`} value={m2(t.sgst)} />
          </>
        )}
        <Divider />
        <KeyValue label="Total" value={m2(t.total)} strong className="text-18" />
        {bill.orders.some((o) => !o.served) && (
          <p className="text-12 text-ink-3">Orders not served yet aren’t in the total.</p>
        )}
      </div>
      <Payments bill={bill} />
    </Card>
  );
}
