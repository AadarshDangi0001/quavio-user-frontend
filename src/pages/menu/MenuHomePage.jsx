import {
  Bell,
  ChevronDown,
  CircleDot,
  ConciergeBell,
  Gift,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  Wifi,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  GroupTabBar,
  LimitAlert,
  RemovedDialog,
  StartGroupSheet,
} from '@/components/group/GroupTabParts';
import RequireTable from '@/components/layout/RequireTable';
import { CartBar, CategoryTile, DishTile, Rail } from '@/components/menu/MenuCards';
import {
  CustomiseSheet,
  FilterSheet,
  RequestServiceSheet,
  TableSheet,
  WifiSheet,
} from '@/components/menu/MenuSheets';
import { Avatar, Button, ErrorState, Img, SectionTitle, Skeleton } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useCartActions } from '@/hooks/useCartActions';
import { getHomeCards } from '@/services/cards';
import { consumeRemovedNotice } from '@/services/groupTab';
import { getItem, getMenuHome } from '@/services/menu';
import { cn } from '@/utils/cx';

/** Header row: Table selector · gift cards · alerts · profile. */
export function MenuTopBar({ onTable }) {
  const { table, user, unread, signedIn } = useApp();
  const { data: cards } = useApi(() => getHomeCards(), []);
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onTable}
        className="flex items-center gap-1 text-16 font-semibold text-brand"
        aria-label={`Table ${table}, change table`}
      >
        Table {table} <ChevronDown size={16} />
      </button>
      <span className="flex-1" />
      <Link
        to="/cards"
        aria-label="Your Quavio Cards"
        className="flex h-8 items-center gap-1.5 rounded-full border border-cream-line bg-cream px-2.5 text-13 font-semibold text-cream-ink"
      >
        <Gift size={15} /> {cards?.cards.length ?? 0}
      </Link>
      <Link
        to="/notifications"
        aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}
        className="relative flex size-9 items-center justify-center text-brand"
      >
        <Bell size={22} strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute top-1.5 right-2 size-2 rounded-full bg-danger ring-2 ring-white" />
        )}
      </Link>
      <Link to={signedIn ? '/profile' : '/login?next=/menu'} aria-label="Profile">
        <Avatar
          name={user?.name || 'Guest'}
          size={36}
          label={signedIn ? undefined : 'G'}
          src={user?.photo}
        />
      </Link>
    </div>
  );
}

/** Venue photo with name, Open · Directions · Wifi chips and a one-line intro. */
export function VenueBanner({ venue, onWifi, compact }) {
  return (
    <div className={cn('relative overflow-hidden rounded-16', compact ? 'h-[150px]' : 'h-[170px]')}>
      <Img src={venue.banner} eager className="absolute inset-0" />
      <span className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/75" aria-hidden />
      <div className="absolute inset-x-3.5 bottom-3 flex flex-col gap-1.5 text-white">
        <h1 className="text-28 leading-8 font-semibold">{venue.name}</h1>
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-white/20 px-2 text-11 backdrop-blur">
            <CircleDot size={10} className={venue.openNow ? 'text-[#7ee08a]' : 'text-danger'} />{' '}
            {venue.openNow ? 'Open' : 'Closed'}
          </span>
          {venue.address && (
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(venue.address)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-6 items-center gap-1 rounded-full bg-white/20 px-2 text-11 backdrop-blur hover:bg-white/30"
            >
              <MapPin size={11} /> Directions
            </a>
          )}
          {venue.wifi && (
            <button
              type="button"
              onClick={onWifi}
              className="inline-flex h-6 items-center gap-1 rounded-full bg-white/20 px-2 text-11 backdrop-blur hover:bg-white/30"
            >
              <Wifi size={11} /> Wifi
            </button>
          )}
          {venue.tags.map((t) => (
            <span
              key={t}
              className="inline-flex h-6 items-center rounded-full bg-white/20 px-2 text-11 backdrop-blur"
            >
              {t}
            </span>
          ))}
        </div>
        <p className="truncate text-12 text-white/90">
          {venue.tagline
            ? `${venue.tagline.slice(0, 48)}${venue.tagline.length > 48 ? '…' : ''} `
            : ''}
          <Link to="/venue" className="ml-0.5 text-[#9cc7ff] underline">
            {venue.tagline ? 'more' : 'About this place'}
          </Link>
        </p>
        {venue.orderingPaused && (
          <p className="text-12 font-semibold text-[#ffd27a]">
            Not taking new orders right now
            {venue.ordering?.reason ? ` · ${venue.ordering.reason}` : ''}
          </p>
        )}
      </div>
    </div>
  );
}

/** Menu home ("Meanu Screen") — the main screen while seated at a table. */
function MenuHome() {
  const navigate = useNavigate();
  const { tab } = useApp();
  const { data, error, reload } = useApi(() => getMenuHome(), []);
  const { add } = useCartActions();
  const { cart, venue } = useApp();
  const [sheet, setSheet] = useState(null);
  const [customise, setCustomise] = useState(null);
  const [alertHidden, setAlertHidden] = useState(false);
  const [removed, setRemoved] = useState(null);

  useEffect(() => {
    consumeRemovedNotice().then((r) => r.removed && setRemoved(r.tabName));
  }, []);

  const quickAdd = async (item) => {
    const full = await getItem(item.id);
    if (full.groups.length) setCustomise(full);
    else add(item);
  };

  const groupTab = () => {
    if (tab && tab.status !== 'settled')
      navigate(tab.isHost ? '/group-tab/manage' : '/group-tab/active');
    else setSheet('group');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-mint-2 to-white to-[220px] pb-44">
      <div className="sticky top-0 z-30 flex flex-col gap-3 bg-mint-2/95 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 backdrop-blur">
        <MenuTopBar onTable={() => setSheet('table')} />
        <div className="flex items-center gap-3">
          <Link
            to="/menu/search"
            className="flex h-10 flex-1 items-center gap-2.5 rounded-10 border border-brand bg-white px-3.5 text-14 text-ink-3"
          >
            <Search size={18} className="text-ink-2" aria-hidden /> Search Dishes or Drinks
          </Link>
          <button
            type="button"
            aria-label="Filter the menu"
            onClick={() => setSheet('filter')}
            className="flex size-10 items-center justify-center text-brand"
          >
            <SlidersHorizontal size={22} />
          </button>
        </div>
        {!alertHidden && <LimitAlert tab={tab} onClose={() => setAlertHidden(true)} />}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <div className="flex flex-col gap-4 px-4">
          <Skeleton className="h-[170px] rounded-16" />
          <Skeleton className="h-12" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="flex flex-col gap-7 px-4">
          {venue && <VenueBanner venue={venue} onWifi={() => setSheet('wifi')} />}
          <div className="-mt-3 grid grid-cols-2 gap-3">
            <Button icon={Users} onClick={groupTab}>
              Group Tab
            </Button>
            <Button icon={ConciergeBell} onClick={() => setSheet('service')}>
              Request Service
            </Button>
          </div>
          {tab && tab.status !== 'settled' && <GroupTabBar tab={tab} className="-mt-4" />}

          {data.popular.length > 0 && (
            <section className="flex flex-col gap-3">
              <SectionTitle title="Popular Here" action="Search" to="/menu/search" />
              <Rail>
                {data.popular.map((i) => (
                  <DishTile key={i.id} item={i} onAdd={quickAdd} />
                ))}
              </Rail>
            </section>
          )}

          {data.drinkSection && data.drinks.length > 0 && (
            <section className="flex flex-col gap-3">
              <SectionTitle
                title="Start With a Drink"
                action={`View ${data.drinkSection.name}`}
                to={`/menu/section/${data.drinkSection.id}`}
              />
              <Rail>
                {data.drinks.map((i) => (
                  <DishTile key={i.id} item={i} variant="drink" onAdd={quickAdd} />
                ))}
              </Rail>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <SectionTitle title="Browse menu" action="All categories" to="/menu/categories" />
            <div className="grid grid-cols-2 gap-3.5">
              {data.sections.map((s) => (
                <CategoryTile
                  key={s.id}
                  to={`/menu/section/${s.id}`}
                  name={s.name}
                  count={s.count}
                  image={s.image}
                  unavailable={s.unavailable}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      <CartBar cart={cart} />
      <StartGroupSheet open={sheet === 'group'} onClose={() => setSheet(null)} />
      <RequestServiceSheet open={sheet === 'service'} onClose={() => setSheet(null)} />
      <TableSheet open={sheet === 'table'} onClose={() => setSheet(null)} />
      <WifiSheet open={sheet === 'wifi'} onClose={() => setSheet(null)} venue={venue} />
      <FilterSheet
        open={sheet === 'filter'}
        onClose={() => setSheet(null)}
        onApply={(f) =>
          navigate(`/menu/section/${data?.sections[0]?.id || 'all'}`, { state: { filters: f } })
        }
      />
      {customise && (
        <CustomiseSheet
          key={customise.id}
          item={customise}
          open
          onClose={() => setCustomise(null)}
          onAdd={(o) => add(customise, o)}
        />
      )}
      <RemovedDialog open={Boolean(removed)} tabName={removed} onClose={() => setRemoved(null)} />
    </div>
  );
}

export default function MenuHomePage() {
  return (
    <RequireTable>
      <MenuHome />
    </RequireTable>
  );
}
