import { Check } from 'lucide-react';

import { cn } from '@/utils/cx';

const CONFETTI = [
  ['left-[18%] top-[12%] size-4 rotate-12 bg-gold/80', 'rounded-2'],
  ['right-[20%] top-[10%] size-4 rotate-45 bg-danger/80', ''],
  ['left-[14%] top-[44%] size-3 bg-danger/50', 'rounded-full'],
  ['right-[12%] top-[34%] size-2.5 bg-gold/60', 'rounded-full'],
  ['left-[26%] bottom-[8%] size-3.5 rotate-12 bg-brand/80', ''],
  ['right-[26%] bottom-[12%] size-3.5 rotate-45 bg-brand-3/80', ''],
];

/** A big success check with confetti, shared by "You're all set" and payment success. */
export function SuccessBurst({ size = 112, className }) {
  return (
    <div
      className={cn(
        'relative mx-auto flex h-[200px] w-[280px] items-center justify-center',
        className,
      )}
      aria-hidden
    >
      {CONFETTI.map(([pos, shape]) => (
        <span key={pos} className={cn('absolute animate-pop-in', pos, shape)} />
      ))}
      <span
        className="flex animate-pop-in items-center justify-center rounded-full bg-brand text-white shadow-cta"
        style={{ width: size, height: size }}
      >
        <Check size={size * 0.42} strokeWidth={2.5} />
      </span>
    </div>
  );
}
