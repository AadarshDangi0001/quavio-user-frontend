import {
  Bell,
  Calendar,
  ChevronRight,
  Gift,
  Info,
  MapPin,
  PiggyBank,
  ScanQrCode,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { Logo } from '@/components/brand/Logo';
import {
  HowCardsWork,
  KnowMoreSheet,
  ProgressCard,
  QuavioCard,
} from '@/components/cards/CardParts';
import { Avatar, Button, ErrorState, IconBubble, Skeleton } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { getHomeCards } from '@/services/cards';
import { cn } from '@/utils/cx';
import { greeting, money } from '@/utils/format';

const FILTERS = [
  ['all', 'All'],
  ['spark', 'Spark', 'bg-[#f97316]'],
  ['treat', 'Treat', 'bg-gold'],
  ['duet', 'Duet', 'bg-[#ec4899]'],
  ['gather', 'Gather', 'bg-blue'],
];

export function HomeTopBar() {
  const { user, unread, signedIn } = useApp();
  const { data } = useApi(() => getHomeCards(), []);
  return (
    <div className="flex items-center gap-3">
      <Logo height={26} className="text-brand" />
      <span className="flex-1" />
      <Link
        to="/cards"
        aria-label="Your Quavio Cards"
        className="flex h-8 items-center gap-1.5 rounded-full border border-cream-line bg-cream px-2.5 text-13 font-semibold text-cream-ink"
      >
        <Gift size={15} /> {data?.cards.length ?? 0}
      </Link>
      <Link
        to="/notifications"
        aria-label="Alerts"
        className="relative flex size-9 items-center justify-center text-brand"
      >
        <Bell size={22} strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute top-1.5 right-2 size-2 rounded-full bg-danger ring-2 ring-white" />
        )}
      </Link>
      <Link to={signedIn ? '/profile' : '/login?next=/home'} aria-label="Profile">
        <Avatar
          name={user?.name || 'Guest'}
          label={signedIn ? undefined : 'G'}
          size={36}
          src={user?.photo}
        />
      </Link>
    </div>
  );
}

/** Home — Cards available / No cards (empty state) / Know more sheet. */
export default function HomePage() {
  const { user, dine, venue, table } = useApp();
  const { data, error, reload } = useApi(() => getHomeCards(), []);
  const [filter, setFilter] = useState('all');
  const [index, setIndex] = useState(0);
  const [knowMore, setKnowMore] = useState(false);
  const rail = useRef(null);
  const cards = (data?.cards || []).filter((c) => filter === 'all' || c.type === filter);
  const active = cards[Math.min(index, cards.length - 1)];
  const empty = data && !data.cards.length;

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-mint-2 to-white to-[260px] pb-28">
      <div className="sticky top-0 z-30 bg-mint-2/95 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 backdrop-blur">
        <HomeTopBar />
      </div>
      <div className="flex flex-col gap-6 px-4">
        <div>
          <p className="flex items-center gap-1 text-12 font-medium text-brand">
            <MapPin size={13} /> {user?.city || 'Lower Parel, Mumbai'}
          </p>
          <h1 className="mt-1 font-serif text-28 leading-9 font-semibold text-ink-1">
            {empty
              ? `Welcome to Quavio, ${user?.firstName || 'friend'}`
              : `${greeting()}, ${user?.firstName || 'there'}`}
          </h1>
          <p className="mt-1 text-13 text-ink-2">
            Your table, your usuals, your rewards all in one tap.
          </p>
        </div>

        {dine ? (
          <Link
            to="/menu"
            className="flex items-center gap-3 rounded-20 border border-mint-line bg-brand p-4 text-white shadow-cta"
          >
            <IconBubble icon={UtensilsCrossed} tone="white" size={44} className="rounded-12" />
            <span className="flex-1">
              <span className="block text-11 font-semibold tracking-wider text-cream uppercase">
                Dining now
              </span>
              <span className="block text-18 font-semibold">
                {venue.name} · Table {table}
              </span>
              <span className="text-12 text-white/75">Open the menu, order and pay</span>
            </span>
            <ChevronRight size={20} />
          </Link>
        ) : (
          <div className="rounded-20 border border-mint-line/60 bg-mint-2 p-5">
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-white px-2.5 text-10 font-bold tracking-wider text-brand uppercase">
              <span className="size-1.5 rounded-full bg-veg" /> Dine-in
            </span>
            <h2 className="mt-3 text-22 font-semibold text-brand">Scan QR to start ordering.</h2>
            <p className="mt-2 text-13 text-brand-3">
              Find the Quavio QR on your table to open the menu, order & pay.
            </p>
            <Button
              to="/scan"
              variant="white"
              size="sm"
              icon={ScanQrCode}
              className="mt-4 text-ink-1 shadow-soft"
            >
              Scan table QR
            </Button>
          </div>
        )}

        <Link
          to="/home/savings"
          className="flex items-center gap-3 rounded-16 border border-line bg-white p-3.5 shadow-soft"
        >
          <span className="flex size-11 items-center justify-center rounded-12 bg-cream text-cream-ink">
            <PiggyBank size={22} aria-hidden />
          </span>
          <span className="flex-1">
            <span className="t-overline text-10 text-ink-3">Saved with Quavio</span>
            <span className="block text-18 font-semibold text-ink-1">
              You’ve saved <span className="text-brand">{money(data?.savings.total ?? 0)}</span>
            </span>
            <span className="text-11 text-ink-2">
              Across {data?.savings.visits ?? 0} visits at {data?.savings.restaurants ?? 0}{' '}
              restaurants
            </span>
          </span>
          <ChevronRight size={18} className="text-ink-3" />
        </Link>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <Skeleton className="h-[200px] rounded-20" />
        ) : empty ? (
          <section className="flex flex-col gap-3">
            <div>
              <h2 className="text-20 font-semibold">Your Quavio Cards</h2>
              <p className="text-13 text-ink-2">Rewards from restaurants you dine at</p>
            </div>
            <div className="flex flex-col items-center gap-3 rounded-20 border border-dashed border-line px-6 py-8 text-center">
              <span className="relative flex size-20 items-center justify-center rounded-full bg-mint-2 text-brand">
                <Gift size={36} strokeWidth={1.5} aria-hidden />
                <Sparkles size={14} className="absolute -top-2 -left-6 text-gold" aria-hidden />
                <Sparkles
                  size={12}
                  className="absolute -right-6 bottom-0 text-brand-3"
                  aria-hidden
                />
              </span>
              <h3 className="text-16 font-semibold">No cards available right now</h3>
              <p className="text-13 text-ink-2">
                Scan a restaurant’s Quavio QR to get its First Visit Card — more cards appear as you
                visit.
              </p>
              <div className="mt-2 grid w-full grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  icon={Info}
                  className="border-line text-ink-1"
                  onClick={() => setKnowMore(true)}
                >
                  Know more
                </Button>
                <Button icon={ScanQrCode} to="/scan">
                  Scan QR
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="flex flex-col gap-3">
              <div className="flex items-end justify-between">
                <span>
                  <h2 className="text-20 font-semibold">Your Quavio Cards</h2>
                  <p className="text-13 text-ink-2">Rewards from restaurants you dine at</p>
                </span>
                <Link to="/cards" className="text-13 font-medium text-brand">
                  See all ›
                </Link>
              </div>
              <div className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4">
                {FILTERS.map(([id, label, dot]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filter === id}
                    onClick={() => {
                      setFilter(id);
                      setIndex(0);
                      rail.current?.scrollTo({ left: 0 });
                    }}
                    className={cn(
                      'flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-13 font-medium',
                      filter === id
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-ink-1',
                    )}
                  >
                    {dot && <span className={cn('size-2 rounded-full', dot)} />}
                    {id === 'all' ? `All · ${data.cards.length}` : label}
                  </button>
                ))}
              </div>
              {cards.length ? (
                <>
                  <div
                    ref={rail}
                    className="-mx-4 no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4"
                    onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / 324))}
                  >
                    {cards.map((c) => (
                      <QuavioCard key={c.id} card={c} to={`/cards/${c.id}`} />
                    ))}
                  </div>
                  <div className="flex justify-center gap-1.5" aria-hidden>
                    {cards.map((c, i) => (
                      <span
                        key={c.id}
                        className={cn(
                          'h-1.5 rounded-full',
                          i === index ? 'w-5 bg-brand' : 'w-1.5 bg-sand-line',
                        )}
                      />
                    ))}
                  </div>
                  {active?.what && (
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        [Gift, 'What you get', active.what],
                        [MapPin, 'Where', active.where],
                        [Calendar, 'When', active.when],
                      ].map(([Icon, label, value]) => (
                        <div key={label} className="rounded-14 border border-line bg-white p-3">
                          <Icon size={16} className="text-brand" aria-hidden />
                          <p className="mt-2 text-10 text-ink-3">{label}</p>
                          <p className="text-12 font-medium text-ink-1">{value}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="rounded-14 bg-sand p-4 text-center text-13 text-ink-2">
                  No {filter} cards yet — keep dining to unlock one.
                </p>
              )}
            </section>

            {data.almostThere.length > 0 && (
              <section className="flex flex-col gap-3">
                <div className="flex items-end justify-between">
                  <span>
                    <h2 className="text-20 font-semibold">Almost there</h2>
                    <p className="text-13 text-ink-2">You’re close to unlocking these rewards</p>
                  </span>
                  <Link to="/cards?tab=collecting" className="text-13 font-medium text-brand">
                    View all ›
                  </Link>
                </div>
                {data.almostThere.map((c) => (
                  <ProgressCard key={c.id} card={c} />
                ))}
              </section>
            )}
          </>
        )}

        <HowCardsWork onKnowMore={() => setKnowMore(true)} />
      </div>
      <KnowMoreSheet open={knowMore} onClose={() => setKnowMore(false)} />
    </div>
  );
}
