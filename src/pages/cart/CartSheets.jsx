import { Clock, Copy, Info, Share2, ShoppingBag, Trash2, Users, Wallet } from 'lucide-react';
import { useState } from 'react';

import { OptionCard } from '@/components/bill/BillParts';
import { RedeemRow } from '@/components/cards/CardParts';
import { Button, ConfirmSheet, Note, Sheet, Switch, TextField, VenueLogo } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { applyCard, applyCoupon, getRedeemableCards, shareBill } from '@/services/cart';
import { money, pluralize, time } from '@/utils/format';
import { notify } from '@/utils/notify';

/** C-02 · Delete your cart? */
export function DeleteCartSheet({ open, onClose, count, onConfirm }) {
  const [busy, setBusy] = useState(false);
  return (
    <ConfirmSheet
      open={open}
      onClose={onClose}
      icon={Trash2}
      title="Delete your cart?"
      confirmLabel="Delete cart"
      cancelLabel="Keep my cart"
      loading={busy}
      onConfirm={async () => {
        setBusy(true);
        await onConfirm();
        setBusy(false);
        onClose();
      }}
    >
      All {pluralize(count, 'item')} and their customisations will be removed. This can’t be undone.
    </ConfirmSheet>
  );
}

/** C-03 · Redeem a Quavio Card. */
export function RedeemCardSheet({ open, onClose, venueName, current, onApplied }) {
  const { data: cards } = useApi(
    () => (open ? getRedeemableCards() : Promise.resolve(null)),
    [open],
  );
  const [picked, setPicked] = useState(current || null);
  const [busy, setBusy] = useState(false);
  const card = cards?.find((c) => c.id === picked);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Redeem a Quavio Card"
      subtitle={`Cards you can use on this order at ${venueName}`}
      footer={
        <Button
          block
          disabled={!card}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            const next = await applyCard(card.id);
            setBusy(false);
            onApplied(next);
            notify(`${card.label} applied`);
            onClose();
          }}
        >
          {card ? `Apply card · save ${money(card.value)}` : 'Select a card'}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        {(cards || []).map((c) => (
          <RedeemRow
            key={c.id}
            card={c}
            selected={picked === c.id}
            onSelect={() => setPicked(c.id)}
          />
        ))}
        <Note tone="sand">
          One card per order. Cards apply only to orders placed after you received them.
        </Note>
      </div>
    </Sheet>
  );
}

/** Apply Coupon (missing in design). */
export function CouponSheet({ open, onClose, onApplied }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (value = code) => {
    setBusy(true);
    setError('');
    try {
      onApplied(await applyCoupon(value));
      notify(`${value.toUpperCase()} applied`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Apply Coupon"
      subtitle="Have a code from Quavio or the venue?"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-start gap-2"
      >
        <TextField
          className="flex-1"
          aria-label="Coupon code"
          placeholder="Enter coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          error={error}
          autoFocus
        />
        <Button type="submit" disabled={!code.trim()} loading={busy}>
          Apply
        </Button>
      </form>
      <p className="mt-5 t-overline text-ink-3">Available for you</p>
      <div className="mt-2 flex items-center gap-3 rounded-14 border border-dashed border-brand bg-mint-2 p-3.5">
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-15 font-bold text-brand">WELCOME10</span>
          <span className="text-12 text-ink-2">10% off your order, up to ₹200</span>
        </span>
        <Button size="xs" variant="outline" onClick={() => submit('WELCOME10')}>
          Apply
        </Button>
      </div>
    </Sheet>
  );
}

/** C-06 · Share bill. */
export function ShareBillSheet({ open, onClose, venue, table, count, amount }) {
  const [allowPay, setAllowPay] = useState(true);
  const [now] = useState(() => Date.now());
  const { data: link } = useApi(
    () => (open ? shareBill({ allowPay }) : Promise.resolve(null)),
    [open, allowPay],
  );
  const share = async () => {
    const url = `https://${link?.url}`;
    if (navigator.share)
      await navigator
        .share({
          title: `${venue.name} bill`,
          text: `Bill for Table ${table} · ${money(amount)}`,
          url,
        })
        .catch(() => {});
    else {
      navigator.clipboard?.writeText(url);
      notify('Bill link copied');
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Share bill"
      subtitle="Send this bill to anyone they can view it and pay."
      footer={
        <Button block icon={Share2} onClick={share} disabled={!link}>
          Share bill link
        </Button>
      }
    >
      <div className="rounded-16 border border-mint-line bg-mint-2 p-4">
        <div className="flex items-center gap-3">
          <VenueLogo initials={venue.initials} tone="orange" size={32} />
          <span>
            <span className="block text-16 font-semibold text-brand">{venue.name}</span>
            <span className="text-12 text-brand-3">
              Table {table} · {pluralize(count, 'item')} · today {time(now)}
            </span>
          </span>
        </div>
        <div className="mt-3 flex items-end justify-between">
          <span className="text-32 font-semibold text-brand">{money(amount)}</span>
          <span className="rounded-full border border-mint-line bg-white px-2.5 py-1 text-12 font-medium text-brand">
            {allowPay ? 'Unpaid · pay via link' : 'View only'}
          </span>
        </div>
      </div>
      <div className="mt-4 flex h-12 items-center gap-3 rounded-12 border border-line bg-sand pr-1.5 pl-4">
        <span className="flex-1 truncate text-15 text-ink-1">{link?.url || '…'}</span>
        <Button
          size="xs"
          variant="white"
          icon={Copy}
          className="border border-line text-ink-1"
          onClick={() => {
            navigator.clipboard?.writeText(`https://${link?.url}`);
            notify('Link copied');
          }}
        >
          Copy
        </Button>
      </div>
      <div className="mt-5 flex items-center gap-4">
        <span className="flex-1">
          <span className="block text-15 font-medium text-ink-1">Let them pay this bill</span>
          <span className="text-12 text-ink-2">
            Anyone with the link can pay. You’ll be notified when it’s paid.
          </span>
        </span>
        <Switch checked={allowPay} onChange={setAllowPay} label="Let them pay this bill" />
      </div>
    </Sheet>
  );
}

/**
 * Place order — C-04 (solo), ST-01 (Group Tab member), ST-02 / C-10 (Group Tab host).
 * Calls onPlace(choice) with 'group' | 'online' | 'later' | 'group-online'.
 */
export function PlaceOrderSheet({ open, onClose, tab, count, amount, cardApplied, onPlace }) {
  const role = tab && tab.status === 'open' ? (tab.isHost ? 'host' : 'member') : 'solo';
  const [choice, setChoice] = useState(
    role === 'member' ? 'group' : role === 'host' ? 'group' : 'online',
  );
  const [busy, setBusy] = useState(false);
  const label =
    role === 'host'
      ? 'Place order'
      : choice === 'online'
        ? `Place order · ${money(amount, { decimals: amount % 1 !== 0 })}`
        : `Place order · ${money(amount)}`;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Place order"
      subtitle={
        role === 'host'
          ? `You’re the host of ${tab.name}. How do you want to pay for the tab?`
          : role === 'member'
            ? 'Choose how you’d like to pay for this order.'
            : 'How would you like to pay?'
      }
      footer={
        <>
          <Note tone="cream">Once you place the order, you won’t be able to cancel it.</Note>
          <Button
            block
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await onPlace(choice);
              setBusy(false);
            }}
          >
            {label}
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-12 bg-sand px-4 py-3 text-15">
        <ShoppingBag size={18} className="text-ink-2" aria-hidden />
        <span className="flex-1 text-ink-1">
          {role === 'solo'
            ? `${pluralize(count, 'item')}${cardApplied ? ' · Card applied' : ''}`
            : `Your order · ${pluralize(count, 'item')}`}
          {role === 'host' && <span className="text-ink-2"> · Tab so far {money(tab.spent)}</span>}
        </span>
        <span className="font-semibold">{money(amount, { decimals: amount % 1 !== 0 })}</span>
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {role === 'member' && (
          <OptionCard
            icon={Users}
            title="Add order to group tab"
            badge="Group Tab"
            checked={choice === 'group'}
            onSelect={() => setChoice('group')}
            name="place"
          >
            {tab.name} · {tab.hostName.split(' ')[0]} (host) settles the tab. You can’t pay this
            bill yourself.
          </OptionCard>
        )}
        {role === 'host' ? (
          <>
            <OptionCard
              icon={Wallet}
              title="Pay for group tab online"
              checked={choice === 'group-online'}
              onSelect={() => setChoice('group-online')}
              name="place"
            >
              Pay everyone’s orders so far {money(tab.spent + amount)} + taxes. New orders are added
              to the tab.
            </OptionCard>
            <OptionCard
              icon={Clock}
              title="Pay for group tab later"
              badge="Most used"
              checked={choice === 'group'}
              onSelect={() => setChoice('group')}
              name="place"
            >
              Keep the tab open and settle everything when you close it.
            </OptionCard>
          </>
        ) : (
          <>
            <OptionCard
              icon={Wallet}
              title="Pay online"
              checked={choice === 'online'}
              onSelect={() => setChoice('online')}
              name="place"
            >
              {role === 'solo'
                ? 'Pay now with UPI or card. Your bill shows as Paid.'
                : 'Pay for your own order now.'}
            </OptionCard>
            <OptionCard
              icon={Clock}
              title="Pay later"
              checked={choice === 'later'}
              onSelect={() => setChoice('later')}
              name="place"
            >
              {role === 'solo'
                ? 'Pay at the end of your meal. Your bill stays Unpaid in Bills until then.'
                : 'Pay for your own order at the end of your meal.'}
            </OptionCard>
          </>
        )}
      </div>
      {tab?.status === 'closed' && (
        <p className="mt-3 flex items-center gap-1.5 text-12 text-ink-2">
          <Info size={13} /> {tab.name} is closed, so this order is just yours.
        </p>
      )}
    </Sheet>
  );
}
