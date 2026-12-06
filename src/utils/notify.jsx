import { AlertTriangle, Check } from 'lucide-react';
import toast from 'react-hot-toast';

import { cn } from '@/utils/cx';

/**
 * notify — small dark toast with a check (or warning) and an optional action.
 *   notify('Added to cart')
 *   notify('Item removed', { action: { label: 'Undo', onClick } })
 *   notify('Couldn’t send OTP', { tone: 'error' })
 */
export function notify(message, { action, tone = 'success', duration } = {}) {
  return toast.custom(
    (t) => (
      <div
        role="status"
        className={cn(
          'flex max-w-[360px] items-center gap-3 rounded-14 bg-ink py-3 pr-4 pl-3 text-white shadow-pop transition-all duration-200',
          t.visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'inline-flex size-6 shrink-0 items-center justify-center rounded-full',
            tone === 'error' ? 'bg-danger text-white' : 'bg-mint-line text-brand',
          )}
        >
          {tone === 'error' ? <AlertTriangle size={13} /> : <Check size={14} strokeWidth={2.75} />}
        </span>
        <span className="text-14 font-medium">{message}</span>
        {action && (
          <button
            type="button"
            className="ml-1 text-14 font-semibold text-mint-line"
            onClick={() => {
              action.onClick?.();
              toast.dismiss(t.id);
            }}
          >
            {action.label}
          </button>
        )}
      </div>
    ),
    { duration: duration ?? 2600 },
  );
}
