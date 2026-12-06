import { Check } from 'lucide-react';

import { img } from '@/mocks/images';
import { cn } from '@/utils/cx';
import { notify } from '@/utils/notify';

const TASTES = [
  ['coffee', 'Coffee'],
  ['pasta', 'Pasta'],
  ['pizza', 'Pizza'],
  ['burgers', 'Burgers'],
  ['sushi', 'Sushi'],
  ['indian', 'Indian'],
  ['chinese', 'Chinese'],
  ['mexican', 'Mexican'],
  ['salads', 'Salads'],
  ['desserts', 'Desserts'],
  ['cocktails', 'Cocktails'],
  ['wine', 'Wine'],
];

/** Picks up to five favourite cuisines (onboarding 09 and Profile → Favourite Categories). */
export function TastePicker({ value, onChange, max = 5 }) {
  const toggle = (id) => {
    if (value.includes(id)) onChange(value.filter((v) => v !== id));
    else if (value.length < max) onChange([...value, id]);
    else notify(`You can pick up to ${max} favourites`, { tone: 'error' });
  };
  return (
    <div className="grid grid-cols-4 gap-x-3 gap-y-5">
      {TASTES.map(([id, label]) => {
        const on = value.includes(id);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(id)}
            className="flex flex-col items-center gap-2"
          >
            <span
              className={cn(
                'relative block size-[72px] rounded-full p-[3px] transition-shadow',
                on ? 'ring-[2.5px] ring-brand' : 'ring-1 ring-line',
              )}
            >
              <img
                src={img(`tastes/${id}`)}
                alt=""
                className="size-full rounded-full object-cover"
                loading="lazy"
              />
              {on && (
                <span className="absolute right-0 bottom-0 flex size-5 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </span>
            <span className={cn('text-13', on ? 'font-semibold text-brand' : 'text-ink-1')}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
