import { Info, LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { BillHero, BillMethodPicker, BillSummary, ItemsCard } from '@/components/bill/BillParts';
import { Page, PageHeader } from '@/components/layout/Page';
import RequireTable from '@/components/layout/RequireTable';
import { Badge, Button, Card, ErrorState, Skeleton, TextField } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import {
  addTableToBill,
  getBill,
  removeTableFromBill,
  requestCounterPayment,
  setBillMethod,
} from '@/services/bills';
import { date, money, time } from '@/utils/format';
import { notify } from '@/utils/notify';

const m2 = (v) => money(v, { decimals: true });

/** 14 · Pay for another table — enter a table number to add its bill. */
export function AddTablePage() {
  const navigate = useNavigate();
  const { data: bill } = useApi(() => getBill(), []);
  const [table, setTable] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const label = table ? `Add Table ${table.padStart(2, '0')}` : 'Add Table';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await addTableToBill(table);
      notify(`Table ${table.padStart(2, '0')} added to your bill`);
      navigate('/bill/combined', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <RequireTable title="Pay for Table">
      <Page
        footer={
          <>
            <Button block size="lg" type="submit" form="add-table" disabled={!table} loading={busy}>
              {label}
            </Button>
            <p className="mt-3 text-center text-12 text-ink-2">
              Can’t find your table? Ask your waiter to merge bills directly on the restaurant POS.
            </p>
          </>
        }
      >
        <PageHeader
          title="Pay for Table"
          titleClassName="text-brand"
          fallback="/bill"
          actions={
            <Badge tone="mint" className="h-7 px-3 text-12">
              QUAVIO
            </Badge>
          }
        />
        <form id="add-table" onSubmit={submit} className="flex flex-col gap-5 px-5">
          {bill && (
            <div className="flex items-center justify-between rounded-16 border border-mint-line/60 bg-mint-2 p-4">
              <span>
                <span className="block text-18 font-semibold text-brand">
                  {bill.venue.name} • Active Session
                </span>
                <span className="text-14 text-ink-2">
                  Your Table: <span className="font-semibold text-brand">{bill.table}</span>
                </span>
              </span>
              <Badge tone="brand">Seated</Badge>
            </div>
          )}
          <h1 className="mt-2 text-24 font-semibold text-brand">Pay for another table?</h1>
          <p className="-mt-2 text-15 text-ink-2">
            Enter the table number you wish to add to your checkout session. Both bills will be
            settled at once.
          </p>
          <TextField
            label="TABLE NUMBER"
            inputMode="numeric"
            placeholder="e.g. 05"
            value={table}
            onChange={(e) => setTable(e.target.value.replace(/\D/g, '').slice(0, 2))}
            error={error}
            autoFocus
            inputClassName="text-18 font-semibold text-brand"
          />
          <p className="flex gap-2.5 rounded-14 border border-cream-line bg-cream/60 p-3.5 text-14 text-ink-2">
            <Info size={18} className="mt-0.5 shrink-0 text-ink-1" aria-hidden />
            <span>
              Only active, unsettled tables at{' '}
              <span className="font-semibold text-ink-1">{bill?.venue.name}</span> can be added to
              your session. Try <span className="font-semibold">05</span>.
            </span>
          </p>
        </form>
      </Page>
    </RequireTable>
  );
}

/** 15 · Review Combined Bill. */
export function CombinedBillPage() {
  const navigate = useNavigate();
  const { data: bill, error, reload } = useApi(() => getBill(), []);
  const [busy, setBusy] = useState(false);
  return (
    <RequireTable title="Your Bill">
      <Page nav>
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !bill ? (
          <Skeleton className="mx-4 h-80" />
        ) : (
          <>
            <PageHeader
              title="Your Bill"
              subtitle={`Table ${bill.table} · ${date(bill.at)} · ${time(bill.at)}`}
              fallback="/bill"
              actions={
                <span className="flex flex-col items-center text-[9px] font-semibold text-brand">
                  <LayoutGrid size={18} />
                  {bill.table}
                </span>
              }
            />
            <div className="flex flex-col gap-4 px-4">
              <BillHero />
              {bill.own.lines.length > 0 && <ItemsCard lines={bill.own.lines} />}
              {bill.added.map((t) => (
                <Card key={t.table} className="border-[1.5px] border-brand p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-15 font-semibold text-brand">
                      Table {t.table}{' '}
                      <span className="text-11 font-normal text-ink-2">(Added Table)</span>
                    </span>
                    <span className="text-15 font-semibold text-brand">{money(t.subtotal)}</span>
                  </div>
                  <div className="mt-3 flex flex-col gap-1.5 text-13 text-ink-2">
                    {t.items.map((i) => (
                      <div key={i.name} className="flex justify-between">
                        <span>
                          {i.name} ×{i.qty}
                        </span>
                        <span>{money(i.price * i.qty)}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await removeTableFromBill(t.table);
                      notify(`Table ${t.table} removed`);
                      if (bill.added.length === 1) navigate('/bill', { replace: true });
                      else reload();
                    }}
                    className="mt-3 w-full text-center text-12 font-medium text-danger underline"
                  >
                    Remove Table {t.table.replace('T-', '')}
                  </button>
                </Card>
              ))}
              <BillSummary
                totals={bill.combined.totals}
                rows={[
                  { label: `${bill.table} Subtotal`, value: bill.own.subtotal },
                  ...bill.added.map((t) => ({ label: `${t.table} Subtotal`, value: t.subtotal })),
                ]}
              />
              <BillMethodPicker
                value={bill.method}
                onChange={async (m) => {
                  await setBillMethod(m);
                  reload();
                }}
              />
              <Button block variant="outline" to="/bill/add-table">
                Pay for another table?
              </Button>
              <Button
                block
                size="lg"
                loading={busy}
                disabled={!bill.added.length}
                onClick={async () => {
                  if (bill.method === 'upi') return navigate('/payment?type=combined');
                  setBusy(true);
                  await requestCounterPayment();
                  setBusy(false);
                  notify('Staff is on the way with the card machine');
                }}
              >
                PAY {m2(bill.combined.totals.total)}
              </Button>
            </div>
          </>
        )}
      </Page>
    </RequireTable>
  );
}
