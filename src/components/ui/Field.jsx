import { Delete, Search, X } from 'lucide-react';
import { useId, useRef } from 'react';

import { cn } from '@/utils/cx';

const box =
  'flex min-h-12 w-full items-center gap-3 rounded-12 border border-line bg-white px-4 text-16 transition-colors focus-within:border-brand focus-within:ring-1 focus-within:ring-brand';

/** Labelled text input (Create profile, Manage profile, Add address…). */
export function TextField({
  label,
  hint,
  error,
  prefix,
  icon: Icon,
  right,
  className,
  inputClassName,
  id,
  required,
  ...input
}) {
  const auto = useId();
  const fid = id || auto;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <label htmlFor={fid} className="text-14 text-ink-2">
          {label}
          {required && <span aria-hidden> *</span>}
        </label>
      )}
      <div
        className={cn(
          box,
          error && 'border-danger focus-within:border-danger focus-within:ring-danger',
        )}
      >
        {Icon && <Icon size={18} className="text-ink-3" aria-hidden />}
        {prefix && (
          <span className="flex items-center gap-3 text-ink-3">
            {prefix}
            <span className="h-5 w-px bg-line" aria-hidden />
          </span>
        )}
        <input
          id={fid}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? `${fid}-hint` : undefined}
          className={cn('h-12 min-w-0 flex-1 bg-transparent text-ink outline-none', inputClassName)}
          {...input}
        />
        {right}
      </div>
      {(error || hint) && (
        <p id={`${fid}-hint`} className={cn('t-caption', error ? 'text-danger' : 'text-ink-3')}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function TextArea({ label, className, id, rows = 3, ...input }) {
  const auto = useId();
  const fid = id || auto;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <label htmlFor={fid} className="text-14 text-ink-2">
          {label}
        </label>
      )}
      <textarea
        id={fid}
        rows={rows}
        className="w-full resize-none rounded-12 border border-line bg-surface px-4 py-3 text-15 outline-none focus:border-brand focus:bg-white"
        {...input}
      />
    </div>
  );
}

/** Menu search box ("Search Dishes or Drinks"). Pass `readOnly` + onClick to use it as a link. */
export function SearchField({
  value,
  onChange,
  onClear,
  placeholder = 'Search Dishes or Drinks',
  className,
  autoFocus,
  readOnly,
  onClick,
  label = 'Search the menu',
}) {
  return (
    <label
      className={cn(
        'relative flex h-[38px] min-w-0 flex-1 items-center gap-2 rounded-10 border border-line bg-white px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20',
        className,
      )}
    >
      <Search size={16} className="shrink-0 text-ink-3" aria-hidden />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        readOnly={readOnly}
        onClick={onClick}
        className="h-full min-w-0 flex-1 bg-transparent text-14 text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="inline-flex text-ink-3 hover:text-ink"
        >
          <X size={14} />
        </button>
      )}
    </label>
  );
}

/**
 * 6-box code input (OTP, Group Tab join code). A single real input sits on top so paste,
 * autofill (one-time-code) and the system keyboard all work.
 *   variant: 'mint' (OTP) | 'outline' (join code)
 */
export function CodeInput({
  value,
  onChange,
  length = 6,
  variant = 'mint',
  error,
  label = 'Verification code',
  autoFocus,
  className,
  readOnly,
}) {
  const ref = useRef(null);
  const chars = value.split('');
  const active = Math.min(value.length, length - 1);
  return (
    <div className={cn('relative', className)}>
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label={label}
        autoFocus={autoFocus}
        readOnly={readOnly}
        maxLength={length}
        className="absolute inset-0 z-10 w-full cursor-text opacity-0"
      />
      <div
        className="grid gap-2.5"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
        aria-hidden
      >
        {Array.from({ length }, (_, i) => {
          const isActive = !readOnly && i === active && value.length < length;
          return (
            <span
              key={i}
              className={cn(
                'flex aspect-[5/6] max-h-[60px] items-center justify-center rounded-10 border text-24 font-medium text-ink',
                variant === 'mint' ? 'border-mint-line/60 bg-mint' : 'border-ink-3/50 bg-white',
                chars[i] && variant === 'mint' && 'bg-mint',
                isActive && 'border-[1.5px] border-brand bg-white',
                error && 'border-danger',
              )}
            >
              {chars[i] || (isActive ? <span className="h-6 w-px animate-pulse bg-ink" /> : '')}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Read-only big digits (join code on GT-04). */
export function CodeDigits({ value, tone = 'light', className }) {
  return (
    <div
      className={cn('grid grid-cols-6 gap-2', className)}
      aria-label={`Join code ${value.split('').join(' ')}`}
    >
      {value.split('').map((d, i) => (
        <span
          key={i}
          className={cn(
            'flex h-[52px] items-center justify-center rounded-10 text-28 font-medium',
            tone === 'light' ? 'bg-white text-ink' : 'border border-ink bg-white text-ink',
          )}
        >
          {d}
        </span>
      ))}
    </div>
  );
}

const KEYS = [
  ['1', ''],
  ['2', 'ABC'],
  ['3', 'DEF'],
  ['4', 'GHI'],
  ['5', 'JKL'],
  ['6', 'MNO'],
  ['7', 'PQRS'],
  ['8', 'TUV'],
  ['9', 'WXYZ'],
];

/** On-screen number pad (GT-10 "Join existing Group Tab"). */
export function Keypad({ onKey, onDelete, className }) {
  return (
    <div className={cn('grid grid-cols-3 gap-1.5 bg-sand-2 p-1.5', className)}>
      {KEYS.map(([k, letters]) => (
        <button
          key={k}
          type="button"
          onClick={() => onKey(k)}
          className="flex h-[46px] flex-col items-center justify-center rounded-6 bg-white shadow-[0_1px_0_rgb(0_0_0/0.25)] active:bg-sand"
        >
          <span className="text-24 leading-none">{k}</span>
          {letters && <span className="text-[9px] font-semibold tracking-widest">{letters}</span>}
        </button>
      ))}
      <span />
      <button
        type="button"
        onClick={() => onKey('0')}
        className="flex h-[46px] items-center justify-center rounded-6 bg-white text-24 shadow-[0_1px_0_rgb(0_0_0/0.25)] active:bg-sand"
      >
        0
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete"
        className="flex h-[46px] items-center justify-center rounded-6 active:bg-white/60"
      >
        <Delete size={22} />
      </button>
    </div>
  );
}
