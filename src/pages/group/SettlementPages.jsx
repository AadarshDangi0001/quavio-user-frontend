import { Bell, Check, Info, Link2, PiggyBank, Share2, Users } from 'lucide-react';
import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  ErrorState,
  KeyValue,
  Ring,
  Skeleton,
  VenueLogo,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useTicker } from '@/hooks/useCountdown';
import { getBill } from '@/services/bills';
import { remindMembers } from '@/services/groupTab';
import { money, time } from '@/utils/format';
import { notify } from '@/utils/notify';

const STATUS = {
  paid: (s) => `Paid · ${s.method || 'UPI'} · ${time(s.paidAt).toLowerCase()}`,
  'link-sent': () => 'Link sent · waiting',
  unpaid: (s) => (s.you ? 'Your share' : 'Not requested yet'),
};

/** ST-05 · Split equally — track payments (host). */
export function SplitTrackingPage() {
  const navigate = useNavigate();
  const { refreshTab } = useApp();
  const tick = useTicker(3000);
  const { data: bill, error, reload } = useApi(() => getBill(), [tick]);
  const st = bill?.settlement;
  const settled = bill?.tab?.status === 'settled';

  useEffect(() => {
    if (settled) {
      refreshTab();
      navigate('/group-tab/settled', { replace: true });
    }
  }, [settled, navigate, refreshTab]);

  if (error)
    return <ErrorState error={error} onRetry={reload} className="min-h-dvh justify-center" />;
  if (!bill) return <Skeleton className="m-6 h-80" />;
  if (!st || st.mode === 'together') return <Navigate to="/bill" replace />;

  const paid = st.shares.filter((s) => s.status === 'paid');
  const collected = paid.reduce((a, s) => a + s.amount, 0);
  const left = st.shares.filter((s) => s.status !== 'paid');
  const remaining = st.total - collected;
  const mine = st.shares.find((s) => s.you);

  const share = async () => {
    const url = `https://quavio.app/b/${bill.tab.code}`;
    if (navigator.share)
      await navigator.share({ title: `${bill.tab.name} bill`, url }).catch(() => {});
    else {
      navigator.clipboard?.writeText(url);
      notify('Payment link copied');
    }
  };

  return (
    <Page
      footer={
        <div className="grid grid-cols-[1fr_1.6fr] gap-3">
          <Button
            variant="outline"
            icon={Bell}
            disabled={!left.length}
            onClick={async () => {
              await remindMembers();
              notify(`Reminded ${left.length} ${left.length === 1 ? 'person' : 'people'}`);
            }}
          >
            Remind all
          </Button>
          {mine && mine.status !== 'paid' ? (
            <Button onClick={() => navigate('/payment?type=share')}>
              Pay my share {money(mine.amount)}
            </Button>
          ) : (
            <Button onClick={() => navigate('/payment?type=remaining')} disabled={!left.length}>
              Pay remaining {money(remaining)}
            </Button>
          )}
        </div>
      }
    >
      <PageHeader title="Split Bill" fallback="/bill" />
      <div className="flex flex-col gap-4 px-4">
        <Card className="flex items-center gap-5 p-5 shadow-card">
          <Ring value={paid.length / st.shares.length} size={84} stroke={7}>
            <span className="text-20 font-semibold">
              {paid.length}/{st.shares.length}
            </span>
          </Ring>
          <span>
            <span className="t-overline text-ink-3">Collected</span>
            <span className="block text-28 font-bold text-ink-1">
              {money(collected)}{' '}
              <span className="text-15 font-normal text-ink-2">of {money(st.total)}</span>
            </span>
            <span className="text-12 text-ink-2">
              {st.mode === 'equal' ? `${money(st.shares[0].amount)} each · ` : ''}
              {left.length
                ? `${left.length} ${left.length === 1 ? 'person' : 'people'} still to pay`
                : 'Everyone has paid'}
            </span>
          </span>
        </Card>
        <Card className="divide-y divide-line px-4">
          {st.shares.map((s) => (
            <div key={s.memberId} className="flex items-center gap-3 py-3.5">
              <Avatar name={s.name} tone={s.tone || (s.you ? 'brand' : 'mint')} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block text-16 font-medium">
                  {s.you ? `${s.name.split(' ')[0]} (you)` : s.name}
                </span>
                <span className="text-12 text-ink-2">{STATUS[s.status](s)}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-16 font-semibold">{money(s.amount)}</span>
                {s.status === 'paid' ? (
                  <Badge tone="green" icon={Check}>
                    Paid
                  </Badge>
                ) : s.you ? (
                  <Badge tone="red">Unpaid</Badge>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await remindMembers(s.memberId);
                      notify(`Reminder sent to ${s.name}`);
                    }}
                    className="inline-flex h-[22px] items-center gap-1 rounded-6 bg-cream px-2 text-11 font-semibold text-cream-ink"
                  >
                    <Bell size={11} /> Remind
                  </button>
                )}
              </span>
            </div>
          ))}
        </Card>
        <div className="flex items-center gap-3 rounded-16 bg-mint-2 p-4">
          <Link2 size={20} className="text-brand" aria-hidden />
          <span className="flex-1">
            <span className="block text-15 font-semibold">Share bill to collect</span>
            <span className="text-12 text-ink-2">
              Anyone with the link can pay their share even without the app.
            </span>
          </span>
          <button
            type="button"
            onClick={share}
            aria-label="Share payment link"
            className="flex size-10 items-center justify-center rounded-full bg-brand text-white"
          >
            <Share2 size={18} />
          </button>
        </div>
        <p className="flex items-center gap-2 text-12 text-ink-3">
          <Info size={14} /> The tab closes automatically once everyone has paid.
        </p>
      </div>
    </Page>
  );
}

/** ST-07 · Tab settled — receipt. */
export function SettledPage() {
  const navigate = useNavigate();
  const { data: bill, error, reload } = useApi(() => getBill(), []);
  if (error)
    return <ErrorState error={error} onRetry={reload} className="min-h-dvh justify-center" />;
  if (!bill) return <Skeleton className="m-6 h-80" />;
  if (!bill.tab) return <Navigate to="/bill" replace />;
  const t = bill.group.totals;
  const paidAt = bill.tab.settledAt || new Date().toISOString();

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-mint-2 to-white to-40% px-5 pt-[max(40px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-[88px] animate-pop-in items-center justify-center rounded-full bg-brand text-white ring-8 ring-mint-line/60">
          <Check size={40} strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="mt-6 font-serif text-28 font-semibold text-ink-1">
          {bill.tab.name} is settled
        </h1>
        <p className="mt-2 text-16 text-ink-2">
          {money(t.total)} paid via {bill.tab.paidVia || 'UPI'} · {time(paidAt).toLowerCase()}
        </p>
      </div>
      <Card className="mt-7 p-5 shadow-card">
        <div className="flex items-center gap-3">
          <VenueLogo initials={bill.venue.initials} size={36} />
          <span>
            <span className="text-17 block text-16 font-semibold">{bill.venue.name}</span>
            <span className="text-12 text-ink-2">
              Table {bill.table} · Bill #QV-{bill.tab.code.slice(0, 5)}
            </span>
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <KeyValue label="Members" value={bill.tab.members.length} />
          <KeyValue label="Item total" value={money(t.subtotal)} />
          <KeyValue label="GST (5%)" value={money(t.gst)} />
          {t.card && (
            <KeyValue label="Quavio Spark card" value={money(-t.card.amount)} tone="green" />
          )}
          {t.coupon && (
            <KeyValue label={t.coupon.code} value={money(-t.coupon.amount)} tone="green" />
          )}
          <Divider />
          <KeyValue label="Total paid" value={money(t.total)} strong className="text-18" />
        </div>
      </Card>
      {(t.card || t.coupon) && (
        <p className="mt-3 flex items-center gap-3 rounded-14 bg-cream px-4 py-3 text-14 text-cream-ink">
          <PiggyBank size={20} aria-hidden />
          <span>
            <span className="block font-medium">
              You saved {money((t.card?.amount || 0) + (t.coupon?.amount || 0))} on this bill
            </span>
            <span className="text-12">Total saved with Quavio: {money(1340)}</span>
          </span>
        </p>
      )}
      <div className="mt-3 flex items-center gap-3 rounded-14 border border-line p-3.5">
        <span className="flex size-10 items-center justify-center rounded-10 bg-gradient-to-br from-blue to-blue-ink text-white">
          <Users size={18} aria-hidden />
        </span>
        <span>
          <span className="block text-15 font-medium">+1 visit towards Quavio Gather</span>
          <span className="text-12 text-ink-2">Group tab orders count too · 3/5 visits</span>
        </span>
      </div>
      <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
        <Button
          variant="outline"
          onClick={async () => {
            const text = `${bill.tab.name} at ${bill.venue.name} — ${money(t.total)} settled`;
            if (navigator.share) await navigator.share({ title: 'Receipt', text }).catch(() => {});
            else {
              navigator.clipboard?.writeText(text);
              notify('Receipt copied');
            }
          }}
        >
          Share receipt
        </Button>
        <Button onClick={() => navigate('/menu', { replace: true })}>Done</Button>
      </div>
    </div>
  );
}
