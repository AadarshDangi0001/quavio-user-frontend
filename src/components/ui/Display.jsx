import { ChevronRight, Info } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '@/utils/cx';
import { initials } from '@/utils/format';

/** Veg / non-veg / egg mark (green square-dot, red square-triangle). */
export function VegMark({ type = 'veg', size = 14, className }) {
  const color =
    type === 'veg'
      ? 'var(--color-veg)'
      : type === 'egg'
        ? 'var(--color-egg)'
        : 'var(--color-danger)';
  return (
    <span
      role="img"
      aria-label={
        type === 'veg' ? 'Vegetarian' : type === 'egg' ? 'Contains egg' : 'Non-vegetarian'
      }
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white',
        className,
      )}
      style={{ width: size, height: size, borderColor: color }}
    >
      {type === 'nonveg' ? (
        <span
          style={{
            width: 0,
            height: 0,
            borderLeft: `${size * 0.26}px solid transparent`,
            borderRight: `${size * 0.26}px solid transparent`,
            borderBottom: `${size * 0.44}px solid ${color}`,
          }}
        />
      ) : (
        <span
          className="rounded-full"
          style={{ width: size * 0.45, height: size * 0.45, background: color }}
        />
      )}
    </span>
  );
}

/** Small allergen/attribute tag ("Gluten", "Dairy"). */
export function Tag({ children, tone = 'gold', className }) {
  const tones = {
    gold: 'border-cream-line bg-cream/60 text-cream-ink',
    grey: 'border-line bg-white text-ink-2',
    green: 'border-veg/50 bg-success-wash text-success',
    mint: 'border-mint-line bg-mint text-brand',
  };
  return (
    <span
      className={cn(
        'inline-flex h-[18px] items-center rounded-4 border px-1.5 text-10 font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Status pill (Preparing, Ready, Paid, Unpaid, Placed, Host…). */
export function Badge({ children, tone = 'mint', icon: Icon, dot, className }) {
  const tones = {
    mint: 'bg-mint text-brand',
    green: 'bg-success-wash text-success',
    amber: 'bg-cream text-cream-ink',
    red: 'bg-danger-wash text-danger',
    grey: 'bg-sand-2 text-ink-2',
    brand: 'bg-brand text-white',
    blue: 'bg-blue-wash text-blue-ink',
    gold: 'bg-[#fdf3dc] text-[#9a6a12]',
  };
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1 rounded-6 px-2 text-11 font-semibold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon size={11} strokeWidth={2.5} aria-hidden />}
      {children}
    </span>
  );
}

const AVATAR_TONES = {
  brand: 'bg-brand text-white',
  teal: 'bg-brand-3 text-white',
  indigo: 'bg-indigo-wash text-indigo-ink',
  pink: 'bg-pink-wash text-pink-ink',
  amber: 'bg-warning-wash text-warning',
  mint: 'bg-mint text-brand',
  orange: 'bg-gradient-to-br from-[#f59e0b] to-[#ea580c] text-white',
  gold: 'bg-gradient-to-br from-[#c9973f] to-[#8a5a12] text-white',
  blue: 'bg-gradient-to-br from-[#3b76f6] to-[#1e3a8a] text-white',
  pinkGrad: 'bg-gradient-to-br from-[#ec4899] to-[#9d174d] text-white',
  white: 'bg-white text-ink',
};

export function Avatar({ name, tone = 'brand', size = 40, src, className, label, serif }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold',
        AVATAR_TONES[tone] || AVATAR_TONES.brand,
        serif && 'font-serif',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) }}
      aria-label={name}
      role="img"
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : label || initials(name)}
    </span>
  );
}

/** Square-ish venue logo tile ("BC", "TW"). */
export function VenueLogo({ initials: text, tone = 'orange', size = 34, className }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-8 font-serif font-bold text-white',
        AVATAR_TONES[tone] || AVATAR_TONES.orange,
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden
    >
      {text}
    </span>
  );
}

export function AvatarStack({ people, size = 26, max = 4, className }) {
  return (
    <span className={cn('flex -space-x-2', className)}>
      {people.slice(0, max).map((p) => (
        <Avatar
          key={p.id || p.name}
          name={p.name}
          tone={p.tone}
          size={size}
          className="ring-2 ring-white"
        />
      ))}
    </span>
  );
}

export function Card({ as: As = 'div', className, children, ...rest }) {
  return (
    <As className={cn('rounded-16 border border-line bg-white', className)} {...rest}>
      {children}
    </As>
  );
}

/** Section title with an optional right link ("Your Usual's · View History"). */
export function SectionTitle({ title, subtitle, action, to, onAction, className, size = 'lg' }) {
  return (
    <div className={cn('flex items-end justify-between gap-3', className)}>
      <div className="flex flex-col gap-0.5">
        <h2
          className={cn(
            'text-ink-1',
            size === 'lg' ? 'text-20 font-medium' : 'text-16 font-semibold',
          )}
        >
          {title}
        </h2>
        {subtitle && <p className="text-13 text-ink-2">{subtitle}</p>}
      </div>
      {action &&
        (to ? (
          <Link
            to={to}
            className="shrink-0 text-13 font-medium text-ink-2 underline underline-offset-2 hover:text-brand"
          >
            {action}
          </Link>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className="shrink-0 text-13 font-medium text-ink-2 underline underline-offset-2 hover:text-brand"
          >
            {action}
          </button>
        ))}
    </div>
  );
}

/** Inline note box. tones: mint · cream · red · sand · blue */
export function Note({ icon: Icon = Info, tone = 'mint', children, className, action }) {
  const tones = {
    mint: 'bg-mint-2 text-brand',
    cream: 'bg-cream text-cream-ink',
    red: 'bg-danger-wash text-danger-ink',
    sand: 'bg-sand-2 text-ink-2',
    blue: 'bg-blue-wash text-blue-ink',
  };
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-12 px-3.5 py-3 text-13',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon size={16} className="mt-px shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function KeyValue({ label, value, strong, tone, className, labelClassName }) {
  const tones = { green: 'text-success', brand: 'text-brand', red: 'text-danger' };
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-3',
        strong ? 'text-16 font-semibold text-ink' : 'text-14 text-ink-2',
        className,
      )}
    >
      <span className={labelClassName}>{label}</span>
      <span
        className={cn(
          'text-right whitespace-nowrap',
          strong ? 'text-ink' : 'text-ink-1',
          tones[tone],
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function Divider({ className, dashed }) {
  return (
    <hr className={cn('border-0 border-t border-line', dashed && 'border-dashed', className)} />
  );
}

export function ProgressBar({ value, tone = 'brand', className, height = 6 }) {
  const tones = {
    brand: 'bg-brand',
    gold: 'bg-gold',
    blue: 'bg-blue',
    danger: 'bg-danger',
    grad: 'bg-gradient-to-r from-gold to-danger',
  };
  return (
    <span
      className={cn('block overflow-hidden rounded-full bg-sand-2', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span
        className={cn('block h-full rounded-full transition-[width] duration-500', tones[tone])}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </span>
  );
}

/** Dashed progress (8/10 visits). */
export function DashProgress({ done, total, color = 'var(--color-blue)', className }) {
  return (
    <span
      className={cn('flex gap-1', className)}
      role="progressbar"
      aria-valuenow={done}
      aria-valuemax={total}
      aria-label={`${done} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="h-1.5 flex-1 rounded-full"
          style={{ background: i < done ? color : 'var(--color-sand-2)' }}
        />
      ))}
    </span>
  );
}

export function Ring({
  value,
  size = 76,
  stroke = 6,
  color = 'var(--color-brand)',
  children,
  className,
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-sand-2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, value))}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

/** Image with a soft placeholder while loading (and if the URL fails). */
export function Img({ src, alt = '', className, imgClassName, eager }) {
  const [state, setState] = useState('loading');
  return (
    <span className={cn('relative block overflow-hidden bg-sand-2', className)}>
      {src && state !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={cn(
            'size-full object-cover transition-opacity duration-300',
            state === 'ok' ? 'opacity-100' : 'opacity-0',
            imgClassName,
          )}
        />
      )}
    </span>
  );
}

export function Skeleton({ className }) {
  return <span className={cn('block animate-pulse rounded-12 bg-sand-2', className)} aria-hidden />;
}

/** A list row with an icon, label, optional value and chevron (Profile menu, settings). */
export function ListRow({
  icon: Icon,
  label,
  value,
  to,
  onClick,
  danger,
  badge,
  chevron = true,
  className,
  description,
}) {
  const inner = (
    <>
      {Icon && (
        <Icon
          size={22}
          strokeWidth={1.75}
          className={cn('shrink-0', danger ? 'text-danger' : 'text-ink-1')}
          aria-hidden
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn('truncate text-16', danger ? 'text-danger' : 'text-ink-1')}>
          {label}
        </span>
        {description && <span className="t-caption text-ink-3">{description}</span>}
      </span>
      {badge != null && (
        <span className="rounded-full bg-mint px-2 py-0.5 text-12 font-semibold text-brand">
          {badge}
        </span>
      )}
      {value && <span className="text-15 text-ink-3">{value}</span>}
      {chevron && !danger && <ChevronRight size={18} className="text-ink-2" aria-hidden />}
    </>
  );
  const cls = cn(
    'flex min-h-12 w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-sand/60',
    className,
  );
  if (to)
    return (
      <Link to={to} className={cls}>
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/** Icon in a soft circle, used on list rows and option cards. */
export function IconBubble({ icon: Icon, tone = 'mint', size = 40, className }) {
  const tones = {
    mint: 'bg-mint-2 text-brand',
    brand: 'bg-brand text-white',
    sand: 'bg-sand-2 text-ink-1',
    cream: 'bg-cream text-cream-ink',
    red: 'bg-danger-wash text-danger',
    blue: 'bg-blue-wash text-blue',
    white: 'bg-white text-brand',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        tones[tone],
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon size={Math.round(size * 0.48)} strokeWidth={1.75} />
    </span>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-10 text-center', className)}>
      {Icon && <IconBubble icon={Icon} size={72} />}
      <h2 className="mt-1 text-18 font-semibold text-ink-1">{title}</h2>
      {children && <div className="max-w-[300px] text-14 text-ink-2">{children}</div>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

/** Error state with retry, used when a request fails. */
export function ErrorState({ error, onRetry, className }) {
  return (
    <div
      className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}
      role="alert"
    >
      <p className="text-16 font-semibold text-ink-1">Something went wrong</p>
      <p className="max-w-[280px] text-14 text-ink-2">{error?.message || 'Please try again.'}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-14 font-semibold text-brand underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}
