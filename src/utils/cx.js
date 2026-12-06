import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge needs to know our custom scales from global.css,
 * otherwise `text-13` (a size) and `text-brand` (a colour) would be treated as the same group.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['10', '11', '12', '13', '14', '15', '16', '18', '20', '22', '24', '28', '32', '40'],
      radius: ['4', '6', '8', '10', '12', '14', '16', '20', '24', '28'],
    },
    classGroups: {
      'text-style': ['t-title', 't-h1', 't-h2', 't-h3', 't-label', 't-caption', 't-overline'],
    },
  },
});

/** Join Tailwind classes; later classes win on conflicts, so `cn('px-4', className)` lets callers override. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const cx = cn;
