import { CalendarClock, Gift, Lock, MapPin, ScanQrCode, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { ProgressCard, QuavioCard } from '@/components/cards/CardParts';
import { CARD_THEME } from '@/components/cards/cardTheme';
import { Page, PageHeader } from '@/components/layout/Page';
import {
  Button,
  Card,
  DashProgress,
  EmptyState,
  ErrorState,
  KeyValue,
  Note,
  Segmented,
  Skeleton,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { getCard, getCards } from '@/services/cards';
import { money } from '@/utils/format';

/** All Quavio Cards / Gift cards (from "See all" and Profile → Gift cards). Missing in design. */
export function CardsPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') || 'available');
  const { data, error, reload } = useApi(() => getCards(), []);
  const list = (data || []).filter((c) => c.status === tab);
  return (
    <Page nav>
      <PageHeader
        title="Your Quavio Cards"
        subtitle="Rewards from restaurants you dine at"
        fallback="/home"
      />
      <div className="flex flex-col gap-4 px-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'available', label: 'Ready to use' },
            { value: 'collecting', label: 'Collecting' },
            { value: 'redeemed', label: 'Used' },
          ]}
        />
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <Skeleton className="h-[200px] rounded-20" />
        ) : !list.length ? (
          <EmptyState
            icon={Gift}
            title={tab === 'redeemed' ? 'No cards used yet' : 'Nothing here yet'}
            action={
              <Button to="/scan" icon={ScanQrCode}>
                Scan a table QR
              </Button>
            }
          >
            {tab === 'redeemed'
              ? 'Cards you redeem on a bill show up here.'
              : 'Dine at Quavio partner restaurants to unlock cards.'}
          </EmptyState>
        ) : tab === 'collecting' ? (
          list.map((c) => <ProgressCard key={c.id} card={c} />)
        ) : (
          <div className="flex flex-col items-center gap-4">
            {list.map((c) => (
              <QuavioCard
                key={c.id}
                card={c}
                to={`/cards/${c.id}`}
                className={tab === 'redeemed' ? 'opacity-60 grayscale' : 'w-full max-w-[360px]'}
              />
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}

/** Card detail — terms, venue, validity, progress. Missing in design. */
export function CardDetailPage() {
  const { id } = useParams();
  const { dine } = useApp();
  const { data: card, error, reload } = useApi(() => getCard(id), [id]);
  if (error)
    return (
      <Page nav>
        <PageHeader title="Card" fallback="/cards" />
        <ErrorState error={error} onRetry={reload} />
      </Page>
    );
  if (!card)
    return (
      <Page nav>
        <PageHeader title="Card" fallback="/cards" />
        <Skeleton className="mx-4 h-[200px] rounded-20" />
      </Page>
    );
  const t = CARD_THEME[card.type];
  const collecting = card.status === 'collecting';
  return (
    <Page nav>
      <PageHeader title={card.label} fallback="/cards" />
      <div className="flex flex-col gap-5 px-4">
        {collecting ? (
          <ProgressCard card={card} to="#" />
        ) : (
          <QuavioCard card={card} className="mx-auto w-full max-w-[380px]" />
        )}
        <Card className="flex flex-col gap-3 p-4">
          <KeyValue label="Venue" value={card.venue.name} />
          {card.venue.area && <KeyValue label="Where" value={card.venue.area} />}
          {card.value && <KeyValue label="Worth" value={money(card.value)} />}
          {card.minSpend && <KeyValue label="Minimum bill" value={money(card.minSpend)} />}
          {card.validTill && (
            <KeyValue
              label="Valid till"
              value={new Date(card.validTill).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            />
          )}
          <KeyValue
            label="Status"
            value={collecting ? 'Collecting' : card.status === 'redeemed' ? 'Used' : 'Ready to use'}
            tone={collecting ? undefined : 'green'}
          />
        </Card>
        {collecting && (
          <Card className="p-4">
            <p className="text-14 font-medium">Your progress</p>
            <DashProgress
              done={card.progress.done}
              total={card.progress.total}
              color={t.solid}
              className="mt-3"
            />
            <p className="mt-2 flex items-center gap-1.5 text-13 text-ink-2">
              <Sparkles size={14} className="text-gold" /> {card.progress.remainingNote}
            </p>
          </Card>
        )}
        <section className="flex flex-col gap-3">
          <h2 className="text-16 font-semibold">How to use it</h2>
          {[
            [MapPin, `Dine at ${card.venue.name} and scan the QR on your table.`],
            [
              Gift,
              collecting
                ? 'Keep visiting — it unlocks automatically when you hit the target.'
                : 'In your cart, tap “Redeem a Quavio Card” or apply it on the bill.',
            ],
            [
              CalendarClock,
              card.validTill
                ? 'Use it before it expires — it can’t be applied to past orders.'
                : 'Only qualifying visits count towards progress.',
            ],
          ].map(([Icon, text]) => (
            <p key={text} className="flex gap-3 text-14 text-ink-2">
              <Icon size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden /> {text}
            </p>
          ))}
        </section>
        <Note icon={Lock} tone="sand">
          One card per order. Valid only at its venue and subject to the venue’s terms.
        </Note>
        {!collecting && card.status === 'available' && (
          <Button block to={dine ? '/cart' : '/scan'} icon={dine ? Gift : ScanQrCode}>
            {dine ? 'Use on my order' : 'Scan table QR to use'}
          </Button>
        )}
      </div>
    </Page>
  );
}
