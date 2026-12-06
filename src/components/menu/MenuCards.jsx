import { ChefHat, ChevronDown, ChevronUp, Clock, Flame, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Img, Stepper, Tag, VegMark } from '@/components/ui';
import { cn } from '@/utils/cx';
import { money } from '@/utils/format';

const rupees = (v) => `₹ ${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

/** Round + button on small dish cards. */
export function AddDot({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-2"
    >
      <Plus size={16} strokeWidth={2.5} />
    </button>
  );
}

/** "Your Usual's" / "Popular in Biryanis" card: image on top, name, one-line description, price, +. */
export function DishTile({ item, onAdd, variant = 'food', className }) {
  return (
    <Link
      to={`/menu/item/${item.id}`}
      className={cn(
        'flex w-[152px] shrink-0 flex-col overflow-hidden rounded-12 border border-line bg-white',
        className,
      )}
    >
      <Img src={item.image} className={variant === 'drink' ? 'h-[102px]' : 'h-[90px]'} />
      <div className="flex flex-1 flex-col gap-0.5 p-2.5">
        <span className="truncate text-13 font-medium text-ink-1">{item.name}</span>
        {variant !== 'drink' && <span className="truncate text-10 text-ink-3">{item.short}</span>}
        <span className="mt-auto flex items-center justify-between pt-1.5">
          <span className="text-15 font-semibold text-ink-1">{rupees(item.price)}</span>
          <AddDot onClick={() => onAdd(item)} label={`Add ${item.name}`} />
        </span>
      </div>
    </Link>
  );
}

/** Horizontal scroller that bleeds to the screen edge. */
export function Rail({ children, className }) {
  return (
    <div
      className={cn('-mx-4 no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1', className)}
    >
      {children}
    </div>
  );
}

/** Photo tile with a dark gradient and the name + count ("Browse menu", "All Categories"). */
export function CategoryTile({ to, name, count, image, unavailable, className }) {
  const body = (
    <>
      <Img src={image} className="absolute inset-0" />
      <span
        className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-black/80"
        aria-hidden
      />
      {unavailable && (
        <span className="absolute inset-0 flex items-center justify-center bg-white/35 backdrop-grayscale">
          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-12 text-ink-2">
            Unavailable
          </span>
        </span>
      )}
      <span className="absolute bottom-3 left-3 flex flex-col text-left text-white">
        <span className="text-16 font-medium">{name}</span>
        <span className="text-12 text-white/70">{count} items</span>
      </span>
    </>
  );
  const cls = cn(
    'relative block aspect-[181/170] overflow-hidden rounded-12 bg-sand-2',
    unavailable && 'pointer-events-none grayscale-[60%]',
    className,
  );
  if (unavailable)
    return (
      <div className={cls} aria-disabled="true" aria-label={`${name} — unavailable`}>
        {body}
      </div>
    );
  return (
    <Link to={to} className={cls}>
      {body}
    </Link>
  );
}

/**
 * Menu list card (03 · menu-items): tags, veg mark, name, description, price, photo with badge + ADD.
 * When the plain item is already in the cart, ADD turns into a − n + stepper.
 */
export function ItemCard({ item, onAdd, line, onQty, qty }) {
  return (
    <div
      className={cn(
        'flex gap-3 rounded-16 border border-line bg-white p-3',
        !item.available && 'opacity-60',
      )}
    >
      <Link to={`/menu/item/${item.id}`} className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <VegMark type={item.veg} size={14} />
          {item.allergens.slice(0, 2).map((a) => (
            <Tag key={a}>{a}</Tag>
          ))}
        </span>
        <span className="text-16 font-medium text-ink-1">{item.name}</span>
        <span className="line-clamp-2 text-11 text-ink-3">{item.short}</span>
        <span className="mt-auto pt-1 text-18 font-medium text-ink-1">{rupees(item.price)}</span>
      </Link>
      <div className="relative h-[124px] w-[118px] shrink-0">
        <Link to={`/menu/item/${item.id}`} tabIndex={-1} aria-hidden>
          <Img src={item.image} className="size-full rounded-12" />
        </Link>
        {item.badge && (
          <span className="absolute top-1.5 left-1.5 rounded-4 bg-brand px-1.5 py-0.5 text-[9px] font-semibold text-white">
            {item.badge}
          </span>
        )}
        <div className="absolute right-1.5 bottom-1.5">
          {!item.available ? (
            <span className="rounded-6 bg-white px-2 py-1 text-11 font-semibold text-ink-3">
              Sold out
            </span>
          ) : line && onQty ? (
            <Stepper
              size="sm"
              value={line.qty}
              onChange={(q) => onQty(line.id, q)}
              label={`${item.name} quantity`}
              className="shadow-soft"
            />
          ) : (
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="h-7 rounded-6 border border-brand bg-white px-4 text-12 font-semibold text-brand shadow-soft hover:bg-mint-2"
            >
              {qty ? `ADD · ${qty}` : 'ADD'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Starters · Details ▾" header that expands the category description. */
export function GroupHeader({ group }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-18 font-semibold text-brand">{group.name}</h2>
        {group.about && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex items-center gap-1 text-12 text-ink-2"
          >
            {open ? 'Close' : 'Details'}
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        )}
      </div>
      {open && <CategoryAbout category={group} />}
    </div>
  );
}

/** "About This Category" panel with prep time / spice / specialty facts. */
export function CategoryAbout({ category, className }) {
  const icons = [Clock, Flame, ChefHat];
  const colors = ['text-ink-3', 'text-danger', 'text-gold'];
  return (
    <div className={cn('rounded-14 border border-mint-line/50 bg-mint-2 p-4', className)}>
      <h3 className="text-16 font-semibold text-brand">About This Category</h3>
      <p className="mt-2 text-13 leading-5 text-ink-2">{category.about}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {category.facts?.map((f, i) => {
          const Icon = icons[i % 3];
          return (
            <span
              key={f}
              className="inline-flex h-6 items-center gap-1 rounded-6 bg-white px-2 text-11 text-ink-2"
            >
              <Icon size={12} className={colors[i % 3]} aria-hidden />
              {f}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Sticky "2 Items added · ₹520 · Continue" bar above the bottom nav. */
export function CartBar({ cart, to = '/cart', nav = true }) {
  if (!cart?.count) return null;
  const first = cart.lines[0];
  return (
    <div className={cn('fixed inset-x-0 z-30 frame px-4', nav ? 'bottom-[84px]' : 'bottom-4')}>
      <Link
        to={to}
        className="flex h-14 animate-pop-in items-center gap-3 rounded-14 bg-brand px-3 text-white shadow-cta"
      >
        <Img src={first?.image} className="size-9 rounded-8" />
        <span className="flex flex-1 flex-col">
          <span className="text-14 font-semibold">
            {cart.count} Item{cart.count === 1 ? '' : 's'} added
          </span>
          <span className="text-12 text-white/75">{money(cart.subtotal)}</span>
        </span>
        <span className="flex items-center gap-2 text-14 font-semibold">
          Continue
          <span className="flex size-5 items-center justify-center rounded-full bg-white text-brand">
            ›
          </span>
        </span>
      </Link>
    </div>
  );
}
