import { Armchair, Car, Music, Phone, Star, Trees, Wifi } from 'lucide-react';

import { Page, PageHeader } from '@/components/layout/Page';
import { Badge, Button, ErrorState, Img, Skeleton } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { getVenue } from '@/services/venue';

const AMENITY_ICONS = {
  'Outdoor Seating': Trees,
  'Valet Parking': Car,
  'Live Music': Music,
  'Private Dining': Armchair,
  'Wi-Fi': Wifi,
};

/** 19 · Venue About — hours, address + map, amenities, photos. */
export default function VenueAboutPage() {
  const { data: v, error, reload } = useApi(() => getVenue(), []);
  return (
    <Page>
      <PageHeader title="About" />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !v ? (
        <Skeleton className="mx-4 h-60" />
      ) : (
        <div className="flex flex-col px-5 pb-10">
          {v.hero && <Img src={v.hero} eager className="h-[162px] rounded-16" alt={v.name} />}
          <h1 className="mt-5 text-28 font-semibold text-brand">{v.name}</h1>
          {v.cuisine && <p className="mt-1 text-15 text-ink-2">{v.cuisine}</p>}
          {v.tagline && <p className="mt-3 text-15 text-ink-2">{v.tagline}</p>}
          {v.rating != null && (
            <p className="mt-3 flex items-center gap-2 text-15">
              <Star size={18} className="text-ink-1" aria-hidden />
              <span className="font-semibold">{v.rating}</span>
              <span className="text-ink-3">•</span>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(v.name)}`}
                target="_blank"
                rel="noreferrer"
                className="text-gold underline"
              >
                {v.reviews} reviews
              </a>
            </p>
          )}

          {v.hours.length > 0 && (
            <section className="mt-6 border-t border-line pt-6">
              <h2 className="text-20 font-semibold text-brand">Hours</h2>
              <p className="mt-3 flex items-center gap-2 text-15 font-semibold text-ink-1">
                Today: {v.todayHours}
                <Badge tone={v.openNow ? 'green' : 'red'}>
                  {v.openNow ? 'Open Now' : 'Closed'}
                </Badge>
              </p>
              <dl className="mt-3 flex flex-col gap-2 text-15 text-ink-2">
                {v.hours.map((h) => (
                  <div key={h.days} className="flex justify-between">
                    <dt>{h.days}</dt>
                    <dd className="text-ink-1">{h.time}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {v.address && (
            <section className="mt-6 border-t border-line pt-6">
              <h2 className="text-20 font-semibold text-brand">Address</h2>
              <p className="mt-2 text-15 text-ink-2">{v.address}</p>
              {v.map && (
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(v.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 block"
                >
                  <Img src={v.map} className="h-[98px] rounded-12" alt="Map" />
                </a>
              )}
              <div className="mt-3 flex items-center justify-between">
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(v.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-14 font-semibold text-gold"
                >
                  Get Directions
                </a>
                {v.phone && (
                  <Button
                    size="xs"
                    variant="soft"
                    icon={Phone}
                    onClick={() => (window.location.href = `tel:${v.phone.replace(/\s/g, '')}`)}
                  >
                    Call venue
                  </Button>
                )}
              </div>
            </section>
          )}

          {v.amenities.length > 0 && (
            <section className="mt-6 border-t border-line pt-6">
              <h2 className="text-20 font-semibold text-brand">Amenities</h2>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {v.amenities.map((a) => {
                  const Icon = AMENITY_ICONS[a] || Star;
                  return (
                    <span
                      key={a}
                      className="inline-flex h-9 items-center gap-2 rounded-full bg-mint px-3.5 text-14 text-brand"
                    >
                      <Icon size={16} aria-hidden /> {a}
                    </span>
                  );
                })}
              </div>
            </section>
          )}

          {v.photos.length > 0 && (
            <section className="mt-6 border-t border-line pt-6">
              <h2 className="text-20 font-semibold text-brand">Photos</h2>
              <div className="-mx-5 mt-3 no-scrollbar flex gap-3 overflow-x-auto px-5">
                {v.photos.map((p, i) => (
                  <Img
                    key={p}
                    src={p}
                    alt={`${v.name} photo ${i + 1}`}
                    className="h-[90px] w-[128px] shrink-0 rounded-10"
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </Page>
  );
}
