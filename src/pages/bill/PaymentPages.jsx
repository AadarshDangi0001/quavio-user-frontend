import {
  Bell,
  Check,
  ChevronRight,
  CreditCard,
  Landmark,
  Lock,
  QrCode,
  Store,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { PayLogo } from '@/components/brand/PaymentIcons';
import { SuccessBurst } from '@/components/layout/Celebrate';
import { Page, PageHeader } from '@/components/layout/Page';
import {
  Badge,
  Button,
  Card,
  Divider,
  ErrorState,
  KeyValue,
  RadioDot,
  Sheet,
  Skeleton,
  TextField,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { getPaymentIntent, pay } from '@/services/bills';
import { getPaymentMethods } from '@/services/profile';
import { cn } from '@/utils/cx';
import { date, money, price, time } from '@/utils/format';
import { notify } from '@/utils/notify';

const m2 = (v) => money(v, { decimals: true });

function useTarget() {
  const [params] = useSearchParams();
  const type = params.get('type') || 'bill';
  const orderId = params.get('orderId');
  return { type, ...(orderId ? { orderId } : {}) };
}

const BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
];
const WALLETS = ['Amazon Pay', 'Paytm Wallet', 'Mobikwik'];

/** A selectable payment row (saved method / UPI app / more options). */
function MethodRow({ icon, title, sub, selected, onSelect, chevron, badge }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex w-full items-center gap-3.5 rounded-14 border p-3.5 text-left transition-colors',
        selected
          ? 'border-[1.5px] border-brand bg-mint-2'
          : 'border-line bg-white hover:border-ink-3/30',
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-10',
          selected ? 'bg-brand text-white' : 'bg-sand-2 text-ink-1',
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-15 font-medium text-ink-1">
          {title}
          {badge && (
            <span className="rounded-4 bg-cream px-1.5 text-10 font-semibold text-cream-ink">
              {badge}
            </span>
          )}
        </span>
        {sub && <span className="block text-12 text-ink-2">{sub}</span>}
      </span>
      {chevron ? (
        <ChevronRight size={18} className="text-ink-2" />
      ) : selected ? (
        <span className="flex size-[22px] items-center justify-center rounded-full bg-brand text-white">
          <Check size={13} strokeWidth={3} />
        </span>
      ) : (
        <RadioDot checked={false} />
      )}
    </button>
  );
}

/**
 * 17 · Standard Payment Options / ST-06 Pay for group tab.
 * ?type=order&orderId=… · bill · combined · group · remaining · share
 */
export function PaymentPage() {
  const target = useTarget();
  const navigate = useNavigate();
  const { tab, refreshTab, refreshCart } = useApp();
  const {
    data: intent,
    error,
    reload,
  } = useApi(() => getPaymentIntent(target), [JSON.stringify(target)]);
  const { data: saved } = useApi(() => getPaymentMethods(), []);
  const [method, setMethod] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [upiId, setUpiId] = useState('');
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const isGroup = ['group', 'remaining', 'share'].includes(target.type);
  const chosen =
    method ||
    (!isGroup && saved?.find((m) => m.isDefault)
      ? `saved:${saved.find((m) => m.isDefault).id}`
      : 'upi');

  const submit = async () => {
    setBusy(true);
    try {
      const kind = chosen.startsWith('saved:')
        ? saved.find((m) => `saved:${m.id}` === chosen)?.type === 'card'
          ? 'card'
          : 'upi'
        : chosen.split(':')[0];
      await new Promise((r) => setTimeout(r, 900));
      const res = await pay(target, kind);
      await Promise.all([refreshTab(), refreshCart()]);
      if (isGroup)
        navigate(
          target.type === 'share' ? (tab?.isHost ? '/bill/split' : '/bill') : '/group-tab/settled',
          {
            replace: true,
            state: res,
          },
        );
      else
        navigate('/payment/success', {
          replace: true,
          state: { ...res, type: target.type, orderId: target.orderId },
        });
      if (target.type === 'share') notify(`Paid your share · ${m2(res.amount)}`);
    } catch (err) {
      notify(err.message, { tone: 'error' });
      setBusy(false);
    }
  };

  if (error)
    return <ErrorState error={error} onRetry={reload} className="min-h-dvh justify-center" />;
  if (!intent)
    return (
      <Page>
        <PageHeader title="Payment" />
        <Skeleton className="mx-4 h-40" />
      </Page>
    );

  const footer = (
    <>
      <Button block size="lg" onClick={submit} loading={busy}>
        {busy ? 'Processing…' : `PAY ${m2(intent.amount)}`}
      </Button>
      <p className="mt-2 text-center text-11 text-ink-3">
        Secured by Razorpay · By paying, you agree to Quavio’s Terms of Service
      </p>
    </>
  );

  return (
    <Page footer={footer}>
      <PageHeader title="Payment" titleClassName="text-brand" />
      <div className="flex flex-col gap-6 px-4">
        {isGroup ? (
          <div className="flex flex-col items-center text-center">
            <p className="text-15 text-ink-2">{intent.title}</p>
            <p className="mt-1 text-40 font-bold text-ink-1">{price(intent.amount)}</p>
            {intent.saving > 0 && (
              <span className="mt-2 rounded-full bg-mint px-3 py-1 text-12 font-medium text-brand">
                You’re saving {money(intent.saving)} with {intent.card?.label || 'Quavio'}
              </span>
            )}
            {intent.note && <span className="mt-2 text-13 text-ink-2">{intent.note}</span>}
            <Card className="mt-5 flex w-full flex-col gap-3 p-4 text-left">
              <KeyValue
                label={`Item total${intent.items ? ` · ${intent.items} items · ${intent.members} members` : ''}`}
                value={money(intent.totals.subtotal)}
              />
              {intent.totals.coupon && (
                <KeyValue
                  label={`Coupon (${intent.totals.coupon.code})`}
                  value={money(-intent.totals.coupon.amount)}
                />
              )}
              {intent.totals.gst > 0 && (
                <KeyValue
                  label={`GST (${intent.totals.gstRate || 5}%)`}
                  value={money(intent.totals.gst)}
                />
              )}
              {intent.totals.card && (
                <KeyValue
                  label="Quavio Card"
                  value={money(-intent.totals.card.amount)}
                  tone="green"
                />
              )}
            </Card>
          </div>
        ) : (
          <div className="rounded-16 bg-mint-2 p-4">
            <h2 className="text-22 font-semibold text-brand">{intent.title}</h2>
            <p className="text-12 text-brand-3">
              {intent.tables ? `Tables ${intent.tables.join(' + ')}` : `Table ${intent.table}`}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-15 text-ink-1">Total Payable</span>
              <span className="text-24 font-bold text-brand">{m2(intent.amount)}</span>
            </div>
            <Link to="/bill" className="mt-1 block text-center text-12 text-gold underline">
              View Bill Details
            </Link>
          </div>
        )}

        {isGroup ? (
          <section className="flex flex-col gap-3">
            <h2 className="text-18 font-medium">Pay with</h2>
            <MethodRow
              icon={<QrCode size={20} />}
              title="UPI"
              badge="Fastest"
              sub="Pay with any UPI app on this phone"
              selected={chosen === 'upi'}
              onSelect={() => setMethod('upi')}
            />
            <MethodRow
              icon={<CreditCard size={20} />}
              title="Credit / Debit card"
              sub="Visa, Mastercard, RuPay"
              selected={chosen === 'card'}
              onSelect={() => setMethod('card')}
            />
            <MethodRow
              icon={<Bell size={20} />}
              title="Pay at table"
              sub="Staff will bring the card machine or collect cash"
              selected={chosen === 'table'}
              onSelect={() => setMethod('table')}
            />
          </section>
        ) : (
          <>
            {saved?.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="t-overline text-15 text-brand">Saved methods</h2>
                {saved.map((m) => (
                  <MethodRow
                    key={m.id}
                    icon={
                      m.type === 'upi' ? <PayLogo app="upi" size={22} /> : <CreditCard size={20} />
                    }
                    title={m.type === 'upi' ? m.handle : `•••• ${m.last4}`}
                    sub={m.type === 'upi' ? 'Saved UPI ID' : `Expires ${m.expiry}`}
                    selected={chosen === `saved:${m.id}`}
                    onSelect={() => setMethod(`saved:${m.id}`)}
                  />
                ))}
              </section>
            )}
            <section className="flex flex-col gap-3">
              <h2 className="t-overline text-15 text-brand">Pay via UPI app</h2>
              <div className="flex gap-5">
                {[
                  ['gpay', 'GPAY'],
                  ['phonepe', 'PHONEPE'],
                  ['paytm', 'PAYTM'],
                ].map(([app, label]) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setMethod(`upi:${app}`)}
                    aria-pressed={chosen === `upi:${app}`}
                    className="flex flex-col items-center gap-2"
                  >
                    <span
                      className={cn(
                        'flex size-14 items-center justify-center rounded-12 border bg-white',
                        chosen === `upi:${app}` ? 'border-[1.5px] border-brand' : 'border-line',
                      )}
                    >
                      <PayLogo app={app} size={26} />
                    </span>
                    <span className="text-11 text-ink-2">{label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSheet('upi')}
                className="text-center text-14 text-brand underline"
              >
                {chosen === 'upi:id' && upiId ? `Paying with ${upiId}` : 'Or enter UPI ID'}
              </button>
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="t-overline text-15 text-brand">More options</h2>
              <MethodRow
                icon={<CreditCard size={20} />}
                title="Credit / Debit Card"
                sub={chosen === 'card' && extra ? extra : 'Add new Visa, Mastercard, RuPay'}
                chevron={chosen !== 'card'}
                selected={chosen === 'card'}
                onSelect={() => setSheet('card')}
              />
              <MethodRow
                icon={<Landmark size={20} />}
                title="Net Banking"
                sub={chosen === 'netbanking' ? extra : 'All Indian major banks supported'}
                chevron={chosen !== 'netbanking'}
                selected={chosen === 'netbanking'}
                onSelect={() => setSheet('bank')}
              />
              <MethodRow
                icon={<Store size={20} />}
                title="Pay at Counter"
                sub="Cash or card at restaurant"
                chevron
                onSelect={() => navigate('/bill')}
              />
              <MethodRow
                icon={<Wallet size={20} />}
                title="Wallets"
                sub={chosen === 'wallet' ? extra : 'Amazon Pay, Paytm, Mobikwik'}
                chevron={chosen !== 'wallet'}
                selected={chosen === 'wallet'}
                onSelect={() => setSheet('wallet')}
              />
            </section>
          </>
        )}
        <p className="flex items-center justify-center gap-1.5 text-12 text-ink-3">
          <Lock size={13} /> Payments are encrypted and secure
        </p>
      </div>

      <Sheet
        open={sheet === 'upi'}
        onClose={() => setSheet(null)}
        title="Enter UPI ID"
        footer={
          <Button
            block
            disabled={!/^[\w.-]+@\w+$/.test(upiId)}
            onClick={() => (setMethod('upi:id'), setSheet(null))}
          >
            Use this UPI ID
          </Button>
        }
      >
        <TextField
          label="UPI ID"
          placeholder="name@okaxis"
          value={upiId}
          onChange={(e) => setUpiId(e.target.value.trim())}
          autoFocus
          hint="We’ll send a collect request to your UPI app."
        />
      </Sheet>
      <CardSheet
        open={sheet === 'card'}
        onClose={() => setSheet(null)}
        onUse={(label) => (setMethod('card'), setExtra(label), setSheet(null))}
      />
      <Sheet
        open={sheet === 'bank' || sheet === 'wallet'}
        onClose={() => setSheet(null)}
        title={sheet === 'bank' ? 'Net Banking' : 'Wallets'}
      >
        <div className="flex flex-col divide-y divide-line">
          {(sheet === 'bank' ? BANKS : WALLETS).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => (
                setMethod(sheet === 'bank' ? 'netbanking' : 'wallet'),
                setExtra(b),
                setSheet(null)
              )}
              className="flex items-center justify-between py-3.5 text-left text-15"
            >
              {b} <ChevronRight size={16} className="text-ink-3" />
            </button>
          ))}
        </div>
      </Sheet>
    </Page>
  );
}

/** Add a card at checkout (missing in design). */
export function CardSheet({
  open,
  onClose,
  onUse,
  title = 'Credit / Debit card',
  cta = 'Use this card',
}) {
  const [c, setC] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const digits = c.number.replace(/\D/g, '');
  const valid = digits.length >= 15 && /^\d{2}\/\d{2}$/.test(c.expiry) && c.cvv.length >= 3;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Visa, Mastercard and RuPay accepted"
      footer={
        <Button
          block
          disabled={!valid}
          onClick={() => onUse(`•••• ${digits.slice(-4)}`, { ...c, number: digits })}
        >
          {cta}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          label="Card number"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 5678 9012 3456"
          value={c.number}
          onChange={(e) =>
            setC({
              ...c,
              number: e.target.value
                .replace(/\D/g, '')
                .slice(0, 16)
                .replace(/(\d{4})(?=\d)/g, '$1 '),
            })
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Expiry"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            value={c.expiry}
            onChange={(e) =>
              setC({
                ...c,
                expiry: e.target.value
                  .replace(/\D/g, '')
                  .slice(0, 4)
                  .replace(/(\d{2})(?=\d)/, '$1/'),
              })
            }
          />
          <TextField
            label="CVV"
            inputMode="numeric"
            autoComplete="cc-csc"
            type="password"
            placeholder="•••"
            value={c.cvv}
            onChange={(e) => setC({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
          />
        </div>
        <TextField
          label="Name on card"
          autoComplete="cc-name"
          value={c.name}
          onChange={(e) => setC({ ...c, name: e.target.value })}
        />
      </div>
    </Sheet>
  );
}

/** 18 · Payment Successful / 16 · Combined Payment Success. */
export function PaymentSuccessPage() {
  const { state } = useLocation();
  const { venue, table } = useApp();
  if (!state?.receiptId) return <Navigate to="/bill" replace />;
  const combined = state.type === 'combined';
  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-mint-2 to-white to-50% px-5 pt-[max(24px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <SuccessBurst />
      <div className="text-center">
        <h1 className="text-32 font-semibold text-brand">Payment Successful!</h1>
        <p className="mt-2 text-40 font-bold text-ink-1">{m2(state.amount)}</p>
        <span className="mt-3 inline-flex rounded-full bg-mint px-4 py-1.5 text-14 font-medium text-brand">
          {combined
            ? `${state.tables.map((t) => `Table ${t.replace('T-', '')}`).join(' and ')} are settled`
            : state.type === 'order'
              ? 'Your order is being prepared'
              : 'Your table is settled'}
        </span>
      </div>
      <Card className="mt-8 p-5 shadow-card">
        <div className="flex items-start justify-between">
          <span>
            <span className="block text-20 font-semibold text-ink-1">{venue?.name}</span>
            <span className="text-12 text-ink-2">{venue?.experience}</span>
          </span>
          <Badge tone="mint">{combined ? 'Combined Bill' : `Table ${table}`}</Badge>
        </div>
        <Divider className="my-4" />
        {combined && (
          <div className="mb-4 flex flex-col gap-2 border-b border-line pb-4">
            {state.tables.map((t, i) => (
              <KeyValue
                key={t}
                label={`Table ${t} ${i === 0 ? '(Your table)' : '(Added table)'}`}
                value={<Badge tone="green">PAID</Badge>}
                className="text-15 text-ink-1"
              />
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2.5">
          <KeyValue label="Order ID" value={state.receiptId} />
          <KeyValue label="Date & Time" value={`${date(state.at)} • ${time(state.at)}`} />
          <KeyValue label="Payment Method" value={state.method} />
          {state.saving > 0 && (
            <KeyValue label="You saved" value={money(state.saving)} tone="green" />
          )}
        </div>
      </Card>
      <div className="mt-auto flex flex-col gap-3 pt-10">
        {combined ? (
          <Button block size="lg" to={`/receipt/${state.receiptId}`}>
            View Combined Receipt
          </Button>
        ) : (
          <Button
            block
            size="lg"
            to={
              state.type === 'order'
                ? `/order-placed/${state.orderId}`
                : `/receipt/${state.receiptId}`
            }
          >
            {state.type === 'order' ? 'View Order Status' : 'View Receipt'}
          </Button>
        )}
        <Button block size="lg" variant="outline" to="/menu">
          Back to Menu
        </Button>
      </div>
    </div>
  );
}
