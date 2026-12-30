import {
  Check,
  ChevronRight,
  Info,
  Pencil,
  ReceiptText,
  Share2,
  Split,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  BillHero,
  BillMethodPicker,
  BillSummary,
  ItemsCard,
  LineRow,
  OptionCard,
} from '@/components/bill/BillParts';
import GroupBillCard from '@/components/group/GroupBillCard';
import { Page, PageHeader } from '@/components/layout/Page';
import RequireTable from '@/components/layout/RequireTable';
import {
  Avatar,
  Badge,
  Button,
  Card,
  DashProgress,
  Divider,
  EmptyState,
  ErrorState,
  IconBubble,
  IconButton,
  KeyValue,
  Note,
  Segmented,
  Sheet,
  Skeleton,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useTicker } from '@/hooks/useCountdown';
import { getBill, requestCounterPayment, setBillMethod } from '@/services/bills';
import { cancelSettlement, requestSettlement } from '@/services/groupTab';
import { date, money, time } from '@/utils/format';
import { notify } from '@/utils/notify';

import { ShareBillSheet } from '../cart/CartSheets';

const m2 = (v) => money(v, { decimals: true });

/** ST-04 · How do you want to settle? (+ custom split editor, missing in design) */
export function SettleSheet({ open, onClose, bill, onDone }) {
  const [mode, setMode] = useState('together');
  const [step, setStep] = useState('pick');
  const [busy, setBusy] = useState(false);
  const members = bill.tab.members;
  const total = bill.group.totals.total;
  const each = Math.round((total / members.length) * 100) / 100;
  const ratio = total / (bill.group.subtotal || 1);
  const [custom, setCustom] = useState(() =>
    Object.fromEntries(members.map((m) => [m.id, String(Math.round(m.spent * ratio))])),
  );
  const assigned = Object.values(custom).reduce((a, v) => a + (Number(v) || 0), 0);
  const mine = members.find((m) => m.you);

  const go = async () => {
    if (mode === 'custom' && step === 'pick') return setStep('custom');
    setBusy(true);
    try {
      await requestSettlement({ mode, custom: mode === 'custom' ? custom : undefined });
      if (mode === 'together') {
        onClose();
        return onDone('pay');
      }
      notify(mode === 'equal' ? `Asked everyone for ${m2(each)}` : 'Payment requests sent');
      onClose();
      onDone('split');
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const cta = {
    together: `Continue · Pay ${money(total)}`,
    equal: `Request ${money(each)} each`,
    individual: 'Send payment requests',
    custom: step === 'pick' ? 'Set amounts' : `Request ${money(assigned)}`,
  }[mode];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={step === 'custom' ? 'Custom split' : 'How do you want to settle?'}
      subtitle={
        step === 'custom'
          ? `Type how much each person pays · ${money(assigned)} of ${money(total)} assigned`
          : `${bill.tab.name} · Grand total ${money(total)}`
      }
      footer={
        <div className="flex gap-3">
          {step === 'custom' && (
            <Button variant="outline" onClick={() => setStep('pick')}>
              Back
            </Button>
          )}
          <Button
            className="flex-1"
            onClick={go}
            loading={busy}
            disabled={step === 'custom' && Math.abs(assigned - total) > 1}
          >
            {cta}
          </Button>
        </div>
      }
    >
      {step === 'pick' ? (
        <div className="flex flex-col gap-3">
          <OptionCard
            icon={Wallet}
            title="Pay together"
            checked={mode === 'together'}
            onSelect={() => setMode('together')}
            name="settle"
          >
            You pay the full {money(total)} for everyone.
          </OptionCard>
          <OptionCard
            icon={Users}
            title="Split equally"
            badge="Popular"
            checked={mode === 'equal'}
            onSelect={() => setMode('equal')}
            name="settle"
          >
            {money(each)} each between {members.length} people. Everyone pays their share.
          </OptionCard>
          <OptionCard
            icon={Split}
            title="Pay individually"
            checked={mode === 'individual'}
            onSelect={() => setMode('individual')}
            name="settle"
          >
            Each person pays for their own items. Your share:{' '}
            {money(Math.round((mine?.spent || 0) * ratio))}.
          </OptionCard>
          <OptionCard
            icon={Pencil}
            title="Custom split"
            checked={mode === 'custom'}
            onSelect={() => setMode('custom')}
            name="settle"
          >
            Choose how much each person pays.
          </OptionCard>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-line rounded-16 border border-line">
          {members.map((m) => (
            <label key={m.id} className="flex items-center gap-3 px-3.5 py-3">
              <Avatar name={m.name} tone={m.tone} size={36} />
              <span className="flex-1">
                <span className="block text-15 font-medium">{m.you ? 'You' : m.name}</span>
                <span className="text-12 text-ink-2">Ordered {money(m.spent)}</span>
              </span>
              <span className="flex h-10 w-28 items-center rounded-10 border border-line px-3 focus-within:border-brand">
                <span className="text-ink-3">₹</span>
                <input
                  inputMode="numeric"
                  value={custom[m.id]}
                  onChange={(e) =>
                    setCustom((c) => ({ ...c, [m.id]: e.target.value.replace(/\D/g, '') }))
                  }
                  aria-label={`Amount for ${m.name}`}
                  className="w-full bg-transparent text-right text-15 font-semibold outline-none"
                />
              </span>
            </label>
          ))}
        </div>
      )}
    </Sheet>
  );
}

function SoloBill({ bill, reload }) {
  const navigate = useNavigate();
  const [counter, setCounter] = useState(false);
  const [busy, setBusy] = useState(false);
  if (bill.own.allPaid && !bill.own.lines.length) return <AllPaid bill={bill} />;
  if (!bill.own.lines.length) return <NoOrders />;
  const online = bill.method === 'upi';
  const pay = async () => {
    if (online) return navigate('/payment?type=bill');
    setBusy(true);
    try {
      await requestCounterPayment();
      setCounter(true);
    } catch (err) {
      if (err.status === 401) return navigate(`/login?next=${encodeURIComponent('/bill')}`);
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <ItemsCard lines={bill.own.lines} />
      <BillSummary totals={bill.own.totals} />
      <BillMethodPicker
        value={bill.method}
        onChange={async (m) => {
          await setBillMethod(m);
          reload();
        }}
      />
      {online && !bill.own.readyToPay && (
        <Note icon={Info} tone="sand">
          Your bill is generated once your food is served
          {bill.own.waitingCount > 1 ? ` (${bill.own.waitingCount} orders still on the way)` : ''}.
          You can pay online then, or choose Pay at Counter now.
        </Note>
      )}
      <Button
        block
        size="lg"
        onClick={pay}
        loading={busy}
        disabled={online && !bill.own.readyToPay}
      >
        {online
          ? `PAY ${m2(bill.own.totals.total)}`
          : `Request bill · ${m2(bill.own.totals.total)}`}
      </Button>
      {bill.venue.groupTab?.enabled !== false && (
        <p className="-mt-2 text-center text-12 text-ink-3">
          Split bill available in Group Tab sessions
        </p>
      )}
      <Sheet
        open={counter}
        onClose={() => setCounter(false)}
        label="Staff is on the way"
        footer={
          <Button block onClick={() => setCounter(false)}>
            Done
          </Button>
        }
      >
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <IconBubble icon={Store} size={64} />
          <h2 className="text-22 font-semibold">Staff is on the way</h2>
          <p className="text-15 text-ink-2">
            We’ve told the team at Table {bill.table}. They’ll bring your bill and collect{' '}
            {m2(bill.own.totals.total)} by cash, card or UPI.
          </p>
          {bill.own.readyToPay && (
            <Button
              variant="link"
              onClick={() => (setCounter(false), navigate('/payment?type=bill'))}
            >
              Pay online instead
            </Button>
          )}
        </div>
      </Sheet>
    </>
  );
}

function NoOrders() {
  return (
    <EmptyState
      icon={ReceiptText}
      title="Nothing to pay yet"
      action={<Button to="/menu">Browse menu</Button>}
    >
      Your bill fills up as you place orders at this table.
    </EmptyState>
  );
}

function AllPaid({ bill }) {
  const last = bill.own.paidOrders.at(-1);
  return (
    <div className="flex flex-col items-center gap-3 rounded-20 bg-mint-2 px-6 py-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-brand text-white">
        <Check size={30} strokeWidth={2.5} aria-hidden />
      </span>
      <h2 className="text-22 font-semibold text-brand">All settled</h2>
      <p className="text-14 text-ink-2">
        Everything you ordered at Table {bill.table} is paid
        {last?.paidVia ? ` via ${last.paidVia}` : ''}. Order more anytime.
      </p>
      <div className="mt-2 flex gap-2">
        <Button variant="outline" to="/profile/history">
          Receipts
        </Button>
        <Button to="/menu">Order more</Button>
      </div>
    </div>
  );
}

/** Host: settle the tab, pay a "together" split, track a split, or change the split. */
function HostSettleActions({ bill, reload, onSettle }) {
  const navigate = useNavigate();
  const { refreshTab } = useApp();
  const [busy, setBusy] = useState(false);
  const tab = bill.tab;
  const st = bill.settlement;
  const nobodyPaid = st && st.shares.every((s) => s.status === 'unpaid');

  const changeSplit = async () => {
    setBusy(true);
    try {
      await cancelSettlement();
      await Promise.all([reload(), refreshTab()]);
      notify(`${tab.name} is open again`);
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (!st && tab.waitingOrders > 0)
    return (
      <Note tone="sand">
        {tab.waitingOrders === 1 ? '1 order is' : `${tab.waitingOrders} orders are`} still being
        prepared. You can settle {tab.name} once everything is served.
      </Note>
    );

  return (
    <>
      {!st ? (
        <Button block size="lg" onClick={onSettle}>
          Settle {m2(bill.group.totals.total)}
        </Button>
      ) : st.mode === 'together' ? (
        <Button block size="lg" onClick={() => navigate('/payment?type=group')}>
          Pay {m2(tab.myShares.reduce((a, s) => a + s.amount, 0))}
        </Button>
      ) : (
        <Button block size="lg" iconRight={ChevronRight} onClick={() => navigate('/bill/split')}>
          Track split payments
        </Button>
      )}
      {nobodyPaid ? (
        <Button block variant="ghost" loading={busy} onClick={changeSplit}>
          Change how to split · reopen the tab
        </Button>
      ) : (
        !st && (
          <p className="-mt-2 text-center text-12 text-ink-3">
            Pay together, split equally, individually or a custom split
          </p>
        )
      )}
    </>
  );
}

/** ST-03 group bill (host) — or the read-only version for members. */
function GroupBill({ bill, reload, onSettle }) {
  const navigate = useNavigate();
  const tab = bill.tab;
  if (!bill.group.byMember.length) return <NoOrders />;
  if (tab.status === 'settled')
    return (
      <Note
        icon={Check}
        tone="mint"
        action={
          <Button size="xs" onClick={() => navigate('/group-tab/settled')}>
            Receipt
          </Button>
        }
      >
        {tab.name} is settled.
      </Note>
    );
  return (
    <>
      <GroupBillCard tabId={tab.id} />
      {tab.isHost ? (
        <HostSettleActions bill={bill} reload={reload} onSettle={onSettle} />
      ) : (
        <Note tone="sand">
          You can only pay your own share. {tab.hostName.split(' ')[0]} (host) settles the group
          bill.
        </Note>
      )}
    </>
  );
}

/**
 * What the host owes once a split is chosen (null before that): their unpaid and paid shares.
 * A covered share of someone else is already part of the host's own.
 */
function hostShare(bill) {
  if (!bill.tab?.isHost || !bill.settlement) return null;
  const all = bill.settlement.shares;
  const mine = all.filter((s) => s.you && s.status !== 'covered');
  const counted = all.filter((s) => s.status !== 'covered');
  const add = (rows) => rows.reduce((a, s) => a + s.amount, 0);
  const due = add(mine.filter((s) => s.status === 'unpaid'));
  return {
    amount: add(mine),
    due,
    paid: mine.length > 0 && due === 0,
    methods: [...new Set(mine.filter((s) => s.status === 'paid').map((s) => s.method))].join(' + '),
    paidCount: counted.filter((s) => s.status === 'paid').length,
    count: counted.length,
  };
}

/** ST-08 (view only) and ST-09 (pay my share) for members; "my bill" for hosts. */
function MyBill({ bill, onGroup }) {
  const navigate = useNavigate();
  const tab = bill.tab;
  const share = bill.settlement?.shares.find((s) => s.you);
  const requested = !tab.isHost && bill.settlement && bill.settlement.mode !== 'together' && share;

  if (requested) {
    const paid = bill.settlement.shares.filter((s) => s.status === 'paid');
    return (
      <>
        <div className="rounded-16 border border-mint-line/60 bg-mint-2 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={tab.hostName} tone="teal" size={32} />
            <span>
              <span className="block text-15 font-semibold text-brand">
                {tab.hostName.split(' ')[0]} split {tab.name}{' '}
                {bill.settlement.mode === 'equal' ? 'equally' : ''}
              </span>
              <span className="text-12 text-ink-2">
                {money(bill.settlement.total)} · {bill.settlement.shares.length} shares · requested{' '}
                {time(bill.settlement.requestedAt)}
              </span>
            </span>
          </div>
          <p className="mt-4 text-11 font-semibold tracking-wider text-gold uppercase">
            Your share
          </p>
          <p className="text-40 font-bold text-brand">{money(share.amount)}</p>
          <div className="mt-2 flex justify-between text-12">
            <span className="font-medium text-brand">
              {paid.length} of {bill.settlement.shares.length} paid
            </span>
            <span className="text-gold">
              {money(paid.reduce((a, s) => a + s.amount, 0))} collected
            </span>
          </div>
          <DashProgress
            done={paid.length}
            total={bill.settlement.shares.length}
            color="var(--color-gold)"
            className="mt-2"
          />
        </div>
        <Card className="p-4">
          <h2 className="text-16 font-medium">
            For reference - what you ordered ({money(bill.mine.subtotal)})
          </h2>
          <div className="mt-1">
            {bill.mine.lines.map((l, i) => (
              <LineRow key={`${l.name}-${i}`} line={l} thumb={false} compact />
            ))}
          </div>
        </Card>
        <Note tone="sand">
          You can only pay your own share. The host settles the rest of the group bill.
        </Note>
        {share.status === 'paid' ? (
          <Note icon={Check} tone="mint">
            You paid your share via {share.method}. Thanks!
          </Note>
        ) : share.status === 'covered' ? (
          <Note icon={Check} tone="mint">
            {tab.hostName.split(' ')[0]} covered your share. You don’t need to pay.
          </Note>
        ) : (
          <div className="grid grid-cols-[1fr_1.6fr] gap-3">
            <Button variant="outline" onClick={() => navigate('/menu')}>
              Pay later
            </Button>
            <Button onClick={() => navigate('/payment?type=share')}>
              Pay my share {money(share.amount)}
            </Button>
          </div>
        )}
      </>
    );
  }

  const split = hostShare(bill);
  // Nothing of the split falls on the host (they ordered nothing in "pay individually").
  const nothingDue = split && split.amount === 0;

  return (
    <>
      <Card className="p-4 shadow-card">
        <div className="flex items-start justify-between">
          <span>
            <span className="t-overline text-ink-3">{split ? 'Your share' : 'Your bill'}</span>
            <span className="block text-32 font-semibold text-ink-1">
              {money(split ? split.amount : bill.mine.total)}
            </span>
            {split && (
              <span className="block text-12 text-ink-2">
                {split.paidCount} of {split.count} paid
              </span>
            )}
          </span>
          {nothingDue ? (
            <Badge tone="mint">Nothing to pay</Badge>
          ) : split?.paid ? (
            <Badge tone="green" icon={Check}>
              Paid · {split.methods}
            </Badge>
          ) : (
            <Badge tone="red" dot>
              Unpaid
            </Badge>
          )}
        </div>
        {split?.due > 0 && (
          <Button block className="mt-3" onClick={() => navigate('/payment?type=share')}>
            Pay my share {money(split.due)}
          </Button>
        )}
        {bill.mine.addedToGroup && (
          <div className="mt-3 flex gap-3 rounded-12 bg-mint-2 p-3">
            <IconBubble icon={Users} tone="brand" size={32} className="rounded-8" />
            <span>
              <span className="block text-14 font-semibold text-brand">Added to {tab.name}</span>
              <span className="text-12 text-ink-2">
                {split
                  ? 'Everyone’s shares are in Group bill.'
                  : tab.isHost
                    ? 'You’re the host — settle the whole tab from Group bill.'
                    : `${tab.hostName.split(' ')[0]} (host) settles this bill. You don’t need to pay.`}
              </span>
            </span>
          </div>
        )}
      </Card>
      {bill.mine.lines.length > 0 ? (
        <>
          <Card className="p-4">
            <h2 className="text-16 font-medium">Your items</h2>
            <div className="mt-1">
              {bill.mine.lines.map((l, i) => (
                <LineRow key={`${l.name}-${i}`} line={l} thumb={false} compact />
              ))}
            </div>
          </Card>
          <Card className="flex flex-col gap-2.5 p-4">
            <KeyValue label="Your items" value={money(bill.mine.subtotal)} />
            <KeyValue label="GST (5%)" value={money(bill.mine.gst)} />
            <Divider />
            <KeyValue
              label={split ? 'Your items total' : 'Your bill'}
              value={money(bill.mine.total)}
              strong
            />
          </Card>
        </>
      ) : (
        <Note tone="sand">You haven’t ordered anything on {tab.name} yet.</Note>
      )}
      <button
        type="button"
        onClick={onGroup}
        className="flex items-center gap-3 rounded-14 bg-sand-2 p-3.5 text-left"
      >
        <ReceiptText size={20} className="text-ink-2" aria-hidden />
        <span className="flex-1">
          <span className="block text-14 font-semibold">Group bill · {tab.name}</span>
          <span className="text-12 text-ink-2">
            {tab.members.length} members · status {tab.status === 'settled' ? 'Paid' : 'Unpaid'}
          </span>
        </span>
        <span className="text-15 font-semibold">{money(bill.group.totals.total)}</span>
        <ChevronRight size={16} />
      </button>
      {bill.own.lines.length > 0 && (
        <Button variant="outline" onClick={() => navigate('/payment?type=bill')}>
          Pay my own orders · {money(bill.own.totals.total)}
        </Button>
      )}
    </>
  );
}

/** After the tab is settled: its one bill stays here instead of "Nothing to pay yet". */
function SettledTabBill({ tab }) {
  return (
    <>
      <Note icon={Check} tone="mint">
        {tab.name} is settled.
      </Note>
      <GroupBillCard tabId={tab.id} />
      <Button block to="/menu">
        Order more
      </Button>
    </>
  );
}

function Bill() {
  const navigate = useNavigate();
  const tick = useTicker(5000);
  const { data: bill, error, reload } = useApi(() => getBill(), [tick]);
  const [view, setView] = useState(null);
  const [sheet, setSheet] = useState(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!bill)
    return (
      <div className="flex flex-col gap-3 px-4">
        <Skeleton className="h-16" />
        <Skeleton className="h-64" />
      </div>
    );

  const grouped = bill.tab && bill.tab.status !== 'settled';
  const tabView = view || (bill.tab?.isHost ? 'group' : 'mine');
  // A settled tab stays on this page until the guest orders something of their own.
  const showsTab = grouped || Boolean(bill.tab && !bill.own.lines.length);
  const split = hostShare(bill);

  return (
    <>
      <PageHeader
        title={bill.tab?.isHost === false ? 'Bills' : 'Your Bill'}
        subtitle={`Table ${bill.table} · ${date(bill.at)} · ${time(bill.at)}`}
        actions={<IconButton icon={Share2} label="Share bill" onClick={() => setSheet('share')} />}
      />
      <div className="flex flex-col gap-4 px-4">
        <BillHero />
        {grouped && (
          <Segmented
            value={tabView}
            onChange={setView}
            options={
              bill.tab.isHost
                ? [
                    { value: 'group', label: `Group bill · ${money(bill.group.totals.total)}` },
                    {
                      value: 'mine',
                      label: split
                        ? `My share · ${money(split.amount)}`
                        : `My bill · ${money(bill.mine.total)}`,
                    },
                  ]
                : [
                    {
                      value: 'mine',
                      label:
                        bill.settlement?.mode && bill.settlement.mode !== 'together'
                          ? `My share · ${money(bill.settlement.shares.find((s) => s.you)?.amount || 0)}`
                          : `My bill · ${money(bill.mine.total)}`,
                    },
                    { value: 'group', label: `Group bill · ${money(bill.group.totals.total)}` },
                  ]
            }
          />
        )}
        {!grouped && bill.tab && !bill.own.lines.length ? (
          <SettledTabBill tab={bill.tab} />
        ) : !grouped ? (
          <>
            <SoloBill bill={bill} reload={reload} />
            {bill.tab && (
              <Button variant="outline" to={`/group-tab/bill/${bill.tab.id}`}>
                View group bill · {bill.tab.name}
              </Button>
            )}
          </>
        ) : tabView === 'group' ? (
          <GroupBill bill={bill} reload={reload} onSettle={() => setSheet('settle')} />
        ) : (
          <MyBill bill={bill} onGroup={() => setView('group')} />
        )}
        {grouped && bill.tab.status === 'open' && bill.tab.isHost && (
          <p className="flex items-center justify-center gap-1.5 text-12 text-ink-3">
            <Info size={13} /> Settling pauses new orders on {bill.tab.name}.
          </p>
        )}
      </div>
      {sheet === 'settle' && (
        <SettleSheet
          open
          bill={bill}
          onClose={() => setSheet(null)}
          onDone={(next) => navigate(next === 'pay' ? '/payment?type=group' : '/bill/split')}
        />
      )}
      <ShareBillSheet
        open={sheet === 'share'}
        onClose={() => setSheet(null)}
        venue={bill.venue}
        table={bill.table}
        count={(showsTab ? bill.group.lines : bill.own.lines).reduce((a, l) => a + l.qty, 0)}
        amount={showsTab ? bill.group.totals.total : bill.own.totals.total}
      />
    </>
  );
}

/** 13 · Bill (solo) · ST-03 Group bill (host) · ST-08 / ST-09 member bill. */
export default function BillPage() {
  return (
    <RequireTable title="Your Bill">
      <Page nav>
        <Bill />
      </Page>
    </RequireTable>
  );
}
