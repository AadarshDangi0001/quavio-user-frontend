import { Check, Clock, Gauge, PiggyBank, ReceiptText } from 'lucide-react';
import { useParams } from 'react-router-dom';

import { Badge, Button, ErrorState, Skeleton } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useTicker } from '@/hooks/useCountdown';
import { getOrder } from '@/services/orders';
import { cn } from '@/utils/cx';
import { money, pluralize } from '@/utils/format';

const ORDER_STEPS = ['Placed', 'Accepted', 'Preparing', 'Served'];

/** Four-segment kitchen progress (Placed · Accepted · Preparing · Served). */
export function OrderSteps({ step }) {
  // step: 0 received → Accepted lit; 1 preparing; 2 ready; 3 delivered
  const lit = Math.min(4, step + 2);
  return (
    <div className="mt-3 grid grid-cols-4 gap-1.5">
      {ORDER_STEPS.map((s, i) => (
        <div key={s} className="flex flex-col gap-2">
          <span
            className={cn(
              'h-1 rounded-full',
              i < lit - 1 ? 'bg-brand' : i === lit - 1 ? 'bg-gold' : 'bg-sand-2',
            )}
          />
          <span className={cn('text-12', i < lit ? 'font-medium text-ink-1' : 'text-ink-3')}>
            {s}
          </span>
        </div>
      ))}
    </div>
  );
}

/** C-05 / C-11 · Your order has been placed. */
export default function OrderPlacedPage() {
  const { id } = useParams();
  const { tab, table } = useApp();
  const tick = useTicker(10000);
  const { data: order, error, reload } = useApi(() => getOrder(id), [id, tick]);

  if (error)
    return <ErrorState error={error} onRetry={reload} className="min-h-dvh justify-center" />;
  if (!order) return <Skeleton className="m-6 h-96" />;

  const inGroup = order.payMode === 'group' && tab;
  const total = order.total;
  const progress = {
    received: 'Waiting for the kitchen to accept',
    preparing: 'Being prepared',
    ready: 'Ready — on its way to you',
    delivered: 'Served — enjoy!',
    cancelled: 'Cancelled by the restaurant',
  }[order.status];

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-mint-2 to-white to-40% px-5 pt-[max(40px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-[88px] animate-pop-in items-center justify-center rounded-full bg-brand text-white ring-8 ring-mint-line/60">
          <Check size={38} strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="mt-6 font-serif text-28 font-semibold text-ink-1">
          Your order has been placed
        </h1>
        <p className="mt-2 text-16 text-ink-2">
          {inGroup ? `Added to ${tab.name} · ` : ''}Order #QV-{order.number}
          {inGroup ? '' : ` · Table ${table}`}
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <div className="rounded-16 border border-line bg-white p-4 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-10 bg-mint-2 text-brand">
              <Clock size={20} aria-hidden />
            </span>
            <span>
              <span className="block text-16 font-semibold text-ink-1">{progress}</span>
              <span className="text-12 text-ink-2">The kitchen has your order</span>
            </span>
          </div>
          <OrderSteps step={order.step} />
        </div>

        <div className="flex items-center gap-3 rounded-16 border border-line bg-white p-4">
          <span className="flex size-10 items-center justify-center rounded-10 bg-mint-2 text-brand">
            <ReceiptText size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-16 font-semibold text-ink-1">
              {money(total, { decimals: total % 1 !== 0 })} · {pluralize(order.count, 'item')}
              {order.coupon ? ` · ${order.coupon.code} applied` : ''}
            </span>
            <span className="text-12 text-ink-2">
              {inGroup
                ? `On the group bill · ${tab.hostName.split(' ')[0]} (host) settles`
                : order.paid
                  ? 'Paid · receipt saved in your history'
                  : 'Pay from Bills once your food is served'}
            </span>
          </span>
          {inGroup || !order.paid ? (
            <Badge tone="red">Unpaid</Badge>
          ) : (
            <Badge tone="green" icon={Check}>
              Paid
            </Badge>
          )}
        </div>

        {inGroup && tab.limit != null ? (
          <p className="flex items-center gap-2.5 rounded-14 bg-cream px-4 py-3 text-14 font-medium text-cream-ink">
            <Gauge size={18} aria-hidden /> {money(tab.remaining)} left on the {tab.name} limit ·
            the host has been notified
          </p>
        ) : order.cardId ? (
          <p className="flex items-center gap-2.5 rounded-14 bg-cream px-4 py-3 text-14 font-medium text-cream-ink">
            <PiggyBank size={18} aria-hidden /> You saved ₹100 with Quavio Spark on this order
          </p>
        ) : null}
      </div>

      <div className="mt-auto grid grid-cols-2 gap-3 pt-10">
        <Button variant="outline" to="/bill">
          {inGroup ? 'View group bill' : 'View bill'}
        </Button>
        <Button to="/menu">Continue ordering</Button>
      </div>
    </div>
  );
}
