import { Info, PiggyBank, TrendingUp } from 'lucide-react';
import { useState } from 'react';

import { Page, PageHeader } from '@/components/layout/Page';
import { Card, EmptyState, ErrorState, Skeleton, VenueLogo } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { getSavings } from '@/services/cards';
import { money } from '@/utils/format';

const RANGES = [
  ['all', 'All time'],
  ['3m', 'Last 3 months'],
  ['month', 'This month'],
];

/** Saved — "You've saved with Quavio". */
export default function SavingsPage() {
  const [range, setRange] = useState('all');
  const { data, error, reload } = useApi(() => getSavings(range), [range]);
  return (
    <Page nav>
      <PageHeader title="Your savings" fallback="/home" />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton className="mx-4 h-60" />
      ) : (
        <div className="flex flex-col gap-4 px-4">
          <div className="relative overflow-hidden rounded-20 border border-mint-line/60 bg-mint-2 p-5">
            <PiggyBank
              size={120}
              strokeWidth={1}
              className="absolute -top-2 -right-4 text-brand/10"
              aria-hidden
            />
            <p className="t-overline text-gold">You’ve saved</p>
            <p className="mt-1 text-40 font-bold text-brand">{money(data.total)}</p>
            <p className="text-14 text-brand-3">
              with Quavio since{' '}
              {new Date(data.since).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                [data.visits, 'Visits'],
                [data.restaurants, 'Restaurants'],
                [data.cardsUsed, 'Cards used'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-12 border border-mint-line/60 bg-mint p-3">
                  <p className="text-20 font-semibold text-brand">{v}</p>
                  <p className="text-12 text-brand-3">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="flex items-center gap-2 rounded-12 bg-cream px-4 py-3 text-14 text-cream-ink">
            <TrendingUp size={16} aria-hidden />{' '}
            <span className="font-semibold">{money(data.thisMonth)}</span> saved this month — your
            best month yet!
          </p>
          <div className="mt-2 flex items-center justify-between">
            <h2 className="text-20 font-medium">Savings history</h2>
            <label className="relative">
              <span className="sr-only">Period</span>
              <select
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="h-8 appearance-none rounded-full border border-line bg-white pr-8 pl-3 text-12 text-ink-1"
              >
                {RANGES.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-10">
                ▾
              </span>
            </label>
          </div>
          {data.history.length ? (
            <Card className="divide-y divide-line px-3.5">
              {data.history.map((h) => (
                <div key={h.id} className="flex items-center gap-3 py-3.5">
                  <VenueLogo
                    initials={h.initials}
                    tone={h.tone === 'pink' ? 'pinkGrad' : h.tone}
                    size={38}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-15 font-medium">{h.venue}</span>
                    <span className="block truncate text-12 text-ink-2">{h.card}</span>
                    <span className="text-11 text-ink-3">
                      {new Date(h.date).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-16 font-semibold text-success">
                      −{money(h.amount)}
                    </span>
                    <span className="text-11 text-ink-3">Saved</span>
                  </span>
                </div>
              ))}
            </Card>
          ) : (
            <EmptyState icon={PiggyBank} title="No savings in this period" />
          )}
          <p className="flex items-center gap-2 text-12 text-ink-3">
            <Info size={14} /> Only cards you actually redeemed count towards your savings.
          </p>
        </div>
      )}
    </Page>
  );
}
