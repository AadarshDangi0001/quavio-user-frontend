import { Check, ChefHat, ReceiptText, Store, Tag as TagIcon, Zap } from 'lucide-react';

import { PayLogo, UpiApps } from '@/components/brand/PaymentIcons';
import { Avatar, Badge, Card, Divider, Img, KeyValue, RadioDot, VegMark } from '@/components/ui';
import { cn } from '@/utils/cx';
import { money, pluralize } from '@/utils/format';

const m2 = (v) => money(v, { decimals: true });

/** "Great food deserves a great finish!" banner on top of the bill. */
export function BillHero() {
  return (
    <div className="flex items-center gap-3 rounded-16 bg-mint px-4 py-3.5">
      <span className="flex size-10 items-center justify-center rounded-full bg-white text-brand">
        <ChefHat size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-15 font-semibold text-brand">
          Great food deserves a great finish!
        </span>
        <span className="text-12 text-ink-2">Review your order and proceed to payment.</span>
      </span>
      <ReceiptText size={28} className="text-brand/30" aria-hidden />
    </div>
  );
}

/** One ordered line: thumbnail, veg mark, name ×qty, options, price. */
export function LineRow({ line, thumb = true, compact }) {
  const opts = (line.options || []).map((o) => o.label).join(' · ') || line.note;
  return (
    <div className={cn('flex items-center gap-3', compact ? 'py-1' : 'py-2.5')}>
      {thumb && <Img src={line.image} className="size-11 shrink-0 rounded-8" />}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'flex items-center gap-1.5 text-ink-1',
            compact ? 'text-13' : 'text-14 font-medium',
          )}
        >
          <VegMark type={line.veg || 'veg'} size={12} />
          <span className="truncate">{compact ? `${line.qty} × ${line.name}` : line.name}</span>
          {!compact && <span className="shrink-0 text-12 text-brand">×{line.qty}</span>}
        </p>
        {opts && !compact && <p className="truncate pl-[18px] text-11 text-ink-3">{opts}</p>}
      </div>
      <span
        className={cn(
          'shrink-0 text-ink-1',
          compact ? 'text-12 text-ink-2' : 'text-15 font-semibold',
        )}
      >
        {money((line.unitPrice ?? line.price) * line.qty)}
      </span>
    </div>
  );
}

export function ItemsCard({ title = 'Items Ordered', lines, children, className }) {
  const count = lines.reduce((a, l) => a + l.qty, 0);
  return (
    <Card className={cn('p-4', className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-15 font-medium text-ink-1">{title}</h2>
        <Badge tone="mint">{pluralize(count, 'item')}</Badge>
      </div>
      <div className="mt-1 divide-y divide-line">
        {children || lines.map((l, i) => <LineRow key={l.id || `${l.name}-${i}`} line={l} />)}
      </div>
    </Card>
  );
}

/** Items grouped by who ordered them (group bill, host view). */
export function MemberItems({ members }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-15 font-medium text-ink-1">Items Ordered</h2>
        <Badge tone="mint">
          {pluralize(
            members.reduce((a, m) => a + m.lines.length, 0),
            'item',
          )}
        </Badge>
      </div>
      <div className="mt-2 divide-y divide-line">
        {members.map((m) => (
          <div key={m.id} className="py-3">
            <div className="flex items-center gap-2.5">
              <Avatar name={m.name} tone={m.tone} size={28} />
              <span className="flex-1 text-14 font-medium text-ink-1">
                {m.you ? `${m.name.split(' ')[0]} (you)` : m.name}
              </span>
              <span className="text-14 font-semibold">{money(m.spent)}</span>
            </div>
            <div className="mt-1.5 pl-[38px]">
              {m.lines.map((l, i) => (
                <LineRow key={`${l.name}-${i}`} line={l} compact thumb={false} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** "Apply this Gift Card — it's eligible" dashed banner. */
export function GiftCardBanner({ card, applied, onToggle }) {
  if (!card) return null;
  return (
    <div className="flex items-center gap-3 rounded-14 border-[1.5px] border-dashed border-brand bg-mint-2 p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-10 bg-gradient-to-br from-[#f97316] to-[#dc2626] text-white">
        <Zap size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-13 font-semibold text-brand">
          Apply this Gift Card — it’s eligible
        </span>
        <span className="block text-11 text-ink-2">
          {card.label} · {card.title} {card.subtitle}
        </span>
      </span>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={applied}
        className={cn(
          'flex h-7 items-center gap-1 rounded-full px-3 text-12 font-semibold',
          applied ? 'bg-brand text-white' : 'border border-brand bg-white text-brand',
        )}
      >
        {applied && <Check size={12} strokeWidth={3} />} {applied ? 'Applied' : 'Apply'}
      </button>
    </div>
  );
}

/** Subtotal → coupon → card → CGST/SGST → Grand Total. */
export function BillSummary({ totals, rows = [], title = 'Bill Summary', className }) {
  return (
    <Card className={cn('p-4', className)}>
      <h2 className="text-15 font-medium text-ink-1">{title}</h2>
      <div className="mt-3 flex flex-col gap-3">
        {rows.length ? (
          rows.map((r) => <KeyValue key={r.label} label={r.label} value={m2(r.value)} />)
        ) : (
          <KeyValue label="Subtotal" value={m2(totals.subtotal)} />
        )}
        {totals.coupon && (
          <KeyValue
            label={
              <span className="inline-flex h-6 items-center gap-1 rounded-6 bg-mint px-2 text-11 font-semibold text-brand">
                <TagIcon size={12} /> {totals.coupon.code} Applied
              </span>
            }
            value={m2(-totals.coupon.amount)}
            tone="green"
          />
        )}
        {totals.card && (
          <KeyValue label="Quavio Card" value={m2(-totals.card.amount)} tone="green" />
        )}
        {totals.gst > 0 && (
          <>
            <KeyValue label={`CGST (${(totals.gstRate || 5) / 2}%)`} value={m2(totals.cgst)} />
            <KeyValue label={`SGST (${(totals.gstRate || 5) / 2}%)`} value={m2(totals.sgst)} />
          </>
        )}
        <Divider />
        <div className="flex items-baseline justify-between text-20 font-semibold text-brand">
          <span>Grand Total</span>
          <span>{m2(totals.total)}</span>
        </div>
      </div>
    </Card>
  );
}

/** "Payment Method · Change" with UPI / Online and Pay at Counter. */
export function BillMethodPicker({ value, onChange, recommended = 'counter' }) {
  const opt = (id, label, icon, extra) => (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col gap-2 rounded-12 border p-3.5',
        value === id ? 'border-[1.5px] border-brand bg-mint-2' : 'border-line',
      )}
    >
      <input
        type="radio"
        name="bill-method"
        value={id}
        checked={value === id}
        onChange={() => onChange(id)}
        className="sr-only"
      />
      <span className="flex items-center gap-3">
        {icon}
        <span
          className={cn('flex-1 text-14 font-medium', value === id ? 'text-brand' : 'text-ink-1')}
        >
          {label}
          {recommended === id && (
            <span className="ml-2 rounded-4 bg-mint px-1.5 py-0.5 text-[9px] font-semibold text-brand">
              Recommended
            </span>
          )}
        </span>
        <RadioDot checked={value === id} />
      </span>
      {extra}
    </label>
  );
  return (
    <Card className="p-4">
      <h2 className="text-15 font-medium text-ink-1">Payment Method</h2>
      <div className="mt-3 flex flex-col gap-2.5">
        {opt('counter', 'Pay at Counter', <Store size={20} className="text-brand" aria-hidden />)}
        {opt('upi', 'UPI / Online', <PayLogo app="upi" size={20} />, <UpiApps className="pl-8" />)}
      </div>
    </Card>
  );
}

/** Big option card with icon, title, badge, description and radio (place order, settle, pay with). */
export function OptionCard({
  icon: Icon,
  title,
  badge,
  children,
  checked,
  onSelect,
  name = 'option',
  disabled,
}) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer items-center gap-3.5 rounded-16 border p-4 transition-colors',
        checked
          ? 'border-[1.5px] border-brand bg-mint-2'
          : 'border-line bg-white hover:border-ink-3/30',
        disabled && 'pointer-events-none opacity-50',
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        disabled={disabled}
        className="sr-only"
      />
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-12',
          checked ? 'bg-brand text-white' : 'bg-sand-2 text-ink-1',
        )}
      >
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-16 font-medium text-ink-1">
          {title}
          {badge && (
            <span className="rounded-4 bg-cream px-1.5 py-0.5 text-10 font-semibold text-cream-ink">
              {badge}
            </span>
          )}
        </span>
        {children && <span className="mt-0.5 block text-12 text-ink-2">{children}</span>}
      </span>
      <RadioDot checked={checked} />
    </label>
  );
}
