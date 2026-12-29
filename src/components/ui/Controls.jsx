import { Check, Minus, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { cn } from '@/utils/cx';

/**
 * Chip — pill toggle.
 *   variant 'solid'  : selected = brand fill (allergies, dietary, favourites tabs)
 *   variant 'soft'   : selected = mint fill + brand border (filters, customise)
 */
export function Chip({
  selected,
  onClick,
  children,
  variant = 'solid',
  icon: Icon,
  className,
  size = 'md',
  ...rest
}) {
  const styles = {
    solid: selected
      ? 'border-brand bg-brand text-white'
      : 'border-sand-line bg-white text-ink hover:border-ink-3/40',
    sand: selected
      ? 'border-brand bg-brand text-white'
      : 'border-transparent bg-sand-2 text-ink-1 hover:bg-sand-line',
    soft: selected
      ? 'border-brand bg-mint text-brand'
      : 'border-line bg-surface text-ink-1 hover:border-ink-3/30',
    mint: selected
      ? 'border-brand bg-brand text-white'
      : 'border-transparent bg-mint text-brand hover:bg-mint-3',
  };
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full border font-medium whitespace-nowrap transition-colors',
        size === 'sm' ? 'h-8 px-3 text-13' : 'h-9 px-4 text-14',
        variant === 'soft' && 'rounded-8 px-3.5',
        styles[variant],
        className,
      )}
      {...rest}
    >
      {Icon ? (
        <Icon size={15} aria-hidden />
      ) : (
        selected && variant !== 'soft' && <Check size={14} strokeWidth={2.5} aria-hidden />
      )}
      {children}
    </button>
  );
}

/** Radio circle used across payment / settlement option cards. */
export function RadioDot({ checked, className }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] bg-white',
        checked ? 'border-brand' : 'border-ink-3/50',
        className,
      )}
    >
      {checked && <span className="size-3 rounded-full bg-brand" />}
    </span>
  );
}

/** A radio option row; the whole row is the hit area. */
export function RadioRow({ checked, onChange, children, className, name, value }) {
  return (
    <label className={cn('relative flex cursor-pointer items-center gap-3', className)}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span className="min-w-0 flex-1">{children}</span>
      <RadioDot checked={checked} />
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-brand' : 'bg-ink-3/30',
      )}
    >
      <span
        className={cn(
          'absolute top-1 left-1 size-5 rounded-full bg-white shadow-soft transition-transform',
          checked && 'translate-x-5',
        )}
      />
    </button>
  );
}

/** Grey pill segmented control (Group bill / My bill). */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div
      role="tablist"
      className={cn('grid gap-1 rounded-12 bg-sand-2 p-1', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 truncate rounded-10 px-2 text-14 transition-colors',
            value === o.value
              ? 'bg-white font-semibold text-ink shadow-soft'
              : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Underlined uppercase tabs (ALL / STARTERS / BIRYANIS…). Scrolls sideways. */
export function UnderlineTabs({ value, onChange, options, className }) {
  const containerRef = useRef(null);
  const activeRef = useRef(null);

  // Keep the active tab in view as `value` changes from outside (e.g. page scroll-spy),
  // not just when the user taps a tab themselves. Scroll only this strip's own scrollLeft —
  // scrollIntoView() here could also nudge the page's vertical scroll since this sits inside
  // a sticky header, which made the whole page jump up/down on every tab change.
  useEffect(() => {
    const container = containerRef.current;
    const btn = activeRef.current;
    if (!container || !btn) return;
    const target = btn.offsetLeft - (container.clientWidth - btn.clientWidth) / 2;
    container.scrollTo({
      left: Math.max(0, target),
      behavior: 'smooth',
    });
  }, [value]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      tabIndex={-1}
      className={cn(
        'no-scrollbar flex gap-6 overflow-x-auto overflow-y-hidden border-b border-line outline-none',
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          ref={value === o.value ? activeRef : undefined}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            '-mb-px shrink-0 border-b-2 pt-1 pb-3 text-13 font-medium tracking-wide uppercase transition-colors outline-none',
            value === o.value ? 'border-brand text-brand' : 'border-transparent text-ink-2',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** − 1 + quantity stepper. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 20,
  size = 'md',
  className,
  label = 'Quantity',
}) {
  const sm = size === 'sm';
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-8 border border-brand bg-white text-brand',
        sm ? 'h-7' : 'h-9',
        className,
      )}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Decrease"
        className={cn(
          'flex h-full items-center justify-center disabled:opacity-40',
          sm ? 'w-7' : 'w-9',
        )}
      >
        <Minus size={sm ? 13 : 16} />
      </button>
      <span
        className={cn(
          'text-center font-semibold text-ink',
          sm ? 'min-w-5 text-13' : 'min-w-6 text-15',
        )}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase"
        className={cn(
          'flex h-full items-center justify-center disabled:opacity-40',
          sm ? 'w-7' : 'w-9',
        )}
      >
        <Plus size={sm ? 13 : 16} />
      </button>
    </div>
  );
}

/** Round stepper used on the item sheet footer: (−) 1 (+). */
export function RoundStepper({ value, onChange, min = 1, max = 20 }) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label="Quantity">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Decrease"
        className="flex size-8 items-center justify-center rounded-full border-[1.5px] border-brand text-brand disabled:opacity-40"
      >
        <Minus size={16} />
      </button>
      <span className="min-w-4 text-center text-16 font-semibold">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase"
        className="flex size-8 items-center justify-center rounded-full border-[1.5px] border-brand text-brand disabled:opacity-40"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
