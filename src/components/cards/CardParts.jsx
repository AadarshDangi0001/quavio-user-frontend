import {
  Check,
  Clock,
  Gift,
  IndianRupee,
  Info,
  Lock,
  QrCode,
  Repeat,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button, DashProgress, IconBubble, RadioDot, Sheet, VenueLogo } from '@/components/ui';
import { cn } from '@/utils/cx';

import { CARD_THEME } from './cardTheme';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** The ticket-shaped Quavio Card (Home carousel, card detail). */
export function QuavioCard({ card, className, to }) {
  const t = CARD_THEME[card.type] || CARD_THEME.spark;
  const Icon = t.icon;
  const body = (
    <div
      className={cn(
        'relative flex h-[200px] w-[312px] shrink-0 flex-col overflow-hidden rounded-20 bg-gradient-to-br p-4 text-white',
        t.grad,
        className,
      )}
    >
      <span
        className="pointer-events-none absolute -top-6 -right-6 font-serif text-[220px] leading-none font-bold text-white/10"
        aria-hidden
      >
        Q
      </span>
      <span className="flex items-center justify-between">
        <span className="inline-flex h-6 items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 text-10 font-semibold tracking-wider uppercase">
          <Icon size={11} aria-hidden /> {card.label}
        </span>
        <Info size={18} className="text-white/70" aria-hidden />
      </span>
      <span className="mt-3 font-serif text-28 leading-8 font-bold">{card.title}</span>
      <span className="text-14 text-white/85">{card.subtitle}</span>
      <span className="relative -mx-4 mt-auto border-t border-dashed border-white/40 px-4 pt-3">
        <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full bg-white" aria-hidden />
        <span className="absolute -top-2.5 -right-2.5 size-5 rounded-full bg-white" aria-hidden />
        <span className="flex items-center gap-2.5">
          <VenueLogo initials={card.venue.initials} tone="white" size={30} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-13 font-medium">{card.venue.name}</span>
            <span className="block truncate text-10 text-white/70">{card.venue.area}</span>
          </span>
          {card.validTill && (
            <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-cream px-2 text-10 font-semibold text-cream-ink">
              <Clock size={11} /> Till {fmtDate(card.validTill)}
            </span>
          )}
        </span>
      </span>
    </div>
  );
  return to ? (
    <Link
      to={to}
      className="shrink-0 snap-center"
      aria-label={`${card.label}: ${card.title} at ${card.venue.name}`}
    >
      {body}
    </Link>
  ) : (
    body
  );
}

/** "Almost there" progress card (Quavio Gather 8/10…). */
export function ProgressCard({ card, to = `/cards/${card.id}` }) {
  const t = CARD_THEME[card.type] || CARD_THEME.gather;
  const Icon = t.icon;
  const p = card.progress;
  return (
    <Link
      to={to}
      className="block rounded-16 border border-line bg-white p-4 hover:border-ink-3/30"
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-10 bg-gradient-to-br text-white',
            t.grad,
          )}
        >
          <Icon size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-10 font-bold tracking-wider uppercase', t.ink)}>
            {card.label}
          </span>
          <span className="block text-15 font-semibold text-ink-1">{card.title}</span>
          <span className="block text-11 text-ink-2">
            {card.venue.name} · {card.venue.area}
          </span>
        </span>
        <Info size={18} className="text-ink-3" aria-hidden />
      </div>
      <div className="mt-3 flex justify-between text-13">
        <span>
          <span className={cn('font-semibold', t.ink)}>
            {p.done}/{p.total}
          </span>{' '}
          {p.unit} completed
        </span>
        <span className={cn('font-semibold', t.ink)}>{Math.round((p.done / p.total) * 100)}%</span>
      </div>
      <DashProgress done={p.done} total={p.total} color={t.solid} className="mt-2" />
      <p className="mt-3 flex items-center gap-1.5 rounded-8 bg-sand px-2.5 py-1.5 text-11 text-ink-2">
        <Sparkles size={12} className="text-gold" aria-hidden /> {p.remainingNote}
      </p>
    </Link>
  );
}

/** Card row in the "Redeem a Quavio Card" sheet (C-03). */
export function RedeemRow({ card, selected, onSelect }) {
  const t = CARD_THEME[card.type] || CARD_THEME.spark;
  const Icon = t.icon;
  const collecting = card.status === 'collecting';
  return (
    <label
      className={cn(
        'relative flex items-center gap-3 rounded-16 border p-3',
        selected ? 'border-[1.5px] border-brand bg-mint-2' : 'border-line',
        collecting || !card.eligible ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
      )}
    >
      <input
        type="radio"
        name="redeem"
        className="sr-only"
        checked={selected}
        disabled={collecting || !card.eligible}
        onChange={onSelect}
      />
      <span
        className={cn(
          'flex h-[52px] w-[60px] shrink-0 items-center justify-center rounded-10 bg-gradient-to-br text-white',
          t.grad,
          collecting && 'opacity-60',
        )}
      >
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-10 font-bold tracking-wider uppercase', t.ink)}>
          {card.label}
        </span>
        <span className="block text-15 font-semibold text-ink-1">{card.title}</span>
        <span className="block text-11 text-ink-2">
          {collecting
            ? `Collecting · ${card.progress.done}/${card.progress.total} ${card.progress.unit} completed`
            : `${card.subtitle}${card.validTill ? ` · valid till ${fmtDate(card.validTill)}` : ''}`}
        </span>
        <span
          className={cn(
            'mt-1.5 inline-flex h-5 items-center gap-1 rounded-full px-2 text-10 font-semibold',
            collecting || !card.eligible ? 'bg-sand-2 text-ink-3' : 'bg-success-wash text-success',
          )}
        >
          {collecting ? <Lock size={10} /> : <Check size={10} strokeWidth={3} />}
          {collecting
            ? `Not redeemable yet · ${card.progress.total - card.progress.done} more ${card.progress.unit}`
            : card.eligible
              ? card.eligibleNote || 'Eligible'
              : `Add ₹${card.minSpend}+ to use`}
        </span>
      </span>
      {!collecting && card.eligible && <RadioDot checked={selected} />}
    </label>
  );
}

const STEPS = [
  [QrCode, 'Scan a restaurant’s QR', 'Your First Visit Card is added automatically.'],
  [
    IndianRupee,
    'Order & meet the minimum spend',
    'Each qualifying visit moves your progress — group tabs count too.',
  ],
  [Gift, 'Unlock & redeem', 'Apply the card on your bill at that venue before it expires.'],
];

export function HowCardsWork({ onKnowMore }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <h2 className="text-20 font-semibold text-ink-1">How Quavio Cards work</h2>
        <button type="button" onClick={onKnowMore} className="text-13 font-medium text-brand">
          Know more ›
        </button>
      </div>
      <ol className="flex flex-col divide-y divide-mint-line/50 rounded-16 border border-mint-line/50 bg-mint-2 px-4">
        {STEPS.map(([Icon, title, body]) => (
          <li key={title} className="flex gap-3 py-3.5">
            <IconBubble icon={Icon} tone="white" size={36} className="rounded-10" />
            <span>
              <span className="block text-15 font-medium text-ink-1">{title}</span>
              <span className="text-12 text-ink-2">{body}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="flex gap-2 text-11 text-ink-3">
        <Lock size={13} className="mt-px shrink-0" aria-hidden /> Cards are valid only at their
        venue and apply to orders placed after you receive them.
      </p>
    </section>
  );
}

const WHEN = [
  [
    QrCode,
    'First scan',
    'You scan a restaurant’s Quavio QR code for the first time you automatically get its First Visit Card.',
  ],
  [
    Check,
    'Scanned venues',
    'You’ve scanned a restaurant’s QR you can see its cards from your very first qualifying visit (e.g. 1/10 visits completed).',
  ],
  [
    TrendingUp,
    'Close to collecting',
    'Once you complete 70% of a card (e.g. 7/10 or 14/20 qualifying visits/orders), you can see it even without scanning that restaurant’s QR.',
  ],
  [
    IndianRupee,
    'Minimum spend',
    'Only visits/orders that meet the card’s minimum spend count group tab orders count too.',
  ],
];

/** "When will I see cards?" info sheet. */
export function KnowMoreSheet({ open, onClose }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="When will I see cards?"
      footer={
        <Button block onClick={onClose}>
          Got It
        </Button>
      }
    >
      <div className="flex items-center gap-3">
        <IconBubble icon={Gift} size={48} className="rounded-12" />
        <span>
          <span className="block text-22 font-semibold text-ink-1">When will I see cards?</span>
          <span className="text-14 text-ink-2">You’ll see cards here when:</span>
        </span>
      </div>
      <ul className="mt-5 flex flex-col gap-4">
        {WHEN.map(([Icon, title, body]) => (
          <li key={title} className="flex gap-3">
            <IconBubble icon={Icon} tone="brand" size={30} className="rounded-8" />
            <span>
              <span className="block text-16 font-medium text-ink-1">{title}</span>
              <span className="text-14 text-ink-2">{body}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-5 rounded-14 border border-cream-line bg-cream p-3.5">
        <div className="flex justify-between text-13 font-medium text-cream-ink">
          <span>Visible without scanning</span>
          <span>7/10</span>
        </div>
        <DashProgress done={7} total={10} color="var(--color-gold)" className="mt-2" />
      </div>
      <p className="mt-4 flex gap-3 rounded-14 bg-sand p-3.5 text-13 text-ink-2">
        <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
        Each card is valid only at its designated venue and is subject to specific validity periods
        and applicable terms and conditions. Benefits can be availed only on orders placed after the
        card has been received. Cards cannot be applied to previous or past orders.
      </p>
    </Sheet>
  );
}
