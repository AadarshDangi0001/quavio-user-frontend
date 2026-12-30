import {
  ChevronDown,
  Gauge,
  Link2,
  LogOut,
  Share2,
  Trash2,
  TriangleAlert,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

import { MemberRow } from '@/components/group/GroupTabParts';
import { Page, PageHeader } from '@/components/layout/Page';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmSheet,
  IconButton,
  KeyValue,
  Note,
  ProgressBar,
  Sheet,
  VegMark,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { closeGroupTab, leaveGroupTab, removeMember, updateTabLimit } from '@/services/groupTab';
import { cn } from '@/utils/cx';
import { money, pluralize, time } from '@/utils/format';
import { notify } from '@/utils/notify';

import { LimitPicker } from './StartTabPages';

function shareTab(tab) {
  const url = `${window.location.origin}/group-tab/join?code=${tab.code}`;
  if (navigator.share)
    return navigator
      .share({ title: tab.name, text: `Join “${tab.name}” — code ${tab.code}`, url })
      .catch(() => {});
  navigator.clipboard?.writeText(url);
  notify('Tab link copied');
}

/** GT-07 · Update tab limit. */
function LimitSheet({ open, onClose, tab, onSaved }) {
  const { venue } = useApp();
  const rules = venue?.groupTab;
  // The restaurant's choices that still cover what's been spent.
  const presets = (rules?.limits || []).filter((v) => v >= tab.spent);
  const [value, setValue] = useState(
    () => presets.find((v) => v !== tab.limit) ?? tab.limit ?? 'custom',
  );
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const amount = value === 'custom' ? Number(custom) || 0 : value;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Update tab limit"
      footer={
        <Button
          block
          loading={busy}
          disabled={value === 'custom' && !amount}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              onSaved(await updateTabLimit(value === null ? null : amount));
              notify(value === null ? 'Limit removed' : `Limit updated to ${money(amount)}`);
              onClose();
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {value === null ? 'Remove limit' : `Update limit to ${money(amount)}`}
        </Button>
      }
    >
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-12 bg-mint-2 text-brand">
          <Gauge size={24} aria-hidden />
        </span>
        <span>
          <span className="block text-22 font-semibold">Update tab limit</span>
          <span className="text-14 text-ink-2">
            {tab.name} · currently {tab.limit != null ? money(tab.limit) : 'no limit'}
          </span>
        </span>
      </div>
      <div className="mt-5 flex items-center justify-between rounded-12 bg-sand px-4 py-3 text-15">
        <span className="flex items-center gap-2 text-ink-2">
          <Wallet size={18} /> Spent so far
        </span>
        <span className="font-semibold">{money(tab.spent)}</span>
      </div>
      <div className="mt-4">
        <LimitPicker
          value={value}
          onChange={setValue}
          current={tab.limit}
          options={presets.map((v) => ({ value: v, label: money(v), hint: 'Limit' }))}
          allowNoLimit={rules?.allowNoLimit}
          allowCustom={rules?.allowCustom}
          custom={custom}
          onCustom={setCustom}
        />
      </div>
      <Note className="mt-4">
        The new limit can’t be lower than what’s already been spent. Members are notified of the
        change.
      </Note>
      {error && (
        <p className="mt-2 text-13 text-danger" role="alert">
          {error}
        </p>
      )}
    </Sheet>
  );
}

function MemberOrders({ member, canRemove, onRemove }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-3">
      <div className="flex items-center gap-2">
        <MemberRow
          member={member}
          className="flex-1"
          onClick={() => setOpen(!open)}
          sub={`${pluralize(member.items, 'item')}${member.lastAt ? ` · ${time(member.lastAt).toLowerCase()}` : ' · nothing yet'}`}
          right={
            <span className="flex items-center gap-1.5">
              <span className="text-16 font-semibold">{money(member.spent)}</span>
              <ChevronDown
                size={16}
                className={cn('text-ink-3 transition-transform', open && 'rotate-180')}
                aria-hidden
              />
            </span>
          }
        />
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${member.name}`}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-danger-wash text-danger hover:bg-danger/15"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
      {open && (
        <div className="mt-2.5 flex flex-col gap-1.5 rounded-12 bg-sand p-3">
          {member.lines.length ? (
            member.lines.map((l, i) => (
              <div key={`${l.name}-${i}`} className="flex items-center gap-2 text-14">
                <VegMark type={l.veg} size={12} />
                <span className="text-12 text-ink-3">{l.qty}×</span>
                <span className="flex-1">{l.name}</span>
                <span className="text-ink-2">{money(l.unitPrice * l.qty)}</span>
              </div>
            ))
          ) : (
            <p className="text-13 text-ink-2">No orders yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** GT-05 · Manage Tab (host) — also the read-only view members see. */
export default function ManageTabPage() {
  const navigate = useNavigate();
  const { tab, setTab, refreshTab } = useApp();
  const [sheet, setSheet] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!tab) return <Navigate to="/menu" replace />;
  const isHost = tab.isHost;
  const open = tab.status === 'open';

  return (
    <Page
      footer={
        open ? (
          <div className="grid grid-cols-[1fr_1.6fr] gap-3">
            <Button variant="outline" onClick={() => setSheet(isHost ? 'close' : 'leave')}>
              {isHost ? (tab.spent > 0 ? 'Settle Tab' : 'Close Tab') : 'Leave Tab'}
            </Button>
            <Button to="/menu">Continue Ordering</Button>
          </div>
        ) : (
          <Button block to="/bill">
            View bill
          </Button>
        )
      }
    >
      <PageHeader
        title="Manage Tab"
        actions={
          <IconButton
            icon={Share2}
            label="Share tab link"
            tone="outline"
            size={38}
            onClick={() => shareTab(tab)}
          />
        }
      />
      <div className="flex flex-col gap-4 px-4">
        <div className="rounded-20 border border-mint-line/60 bg-mint-2 p-4">
          <div className="flex items-start justify-between">
            <span>
              <span className="text-11 font-bold tracking-widest text-gold uppercase">
                {tab.name} · {tab.table}
              </span>
              <span className="block text-15 text-brand">Total spent</span>
            </span>
            <Badge tone={open ? 'green' : 'grey'} dot className="rounded-full bg-white">
              {open ? 'Open' : tab.status === 'closed' ? 'Closed' : 'Settled'}
            </Badge>
          </div>
          <p className="mt-2 text-40 font-bold text-brand">
            {money(tab.spent)}
            {tab.limit != null && (
              <span className="text-18 font-normal text-ink-2"> / {money(tab.limit)}</span>
            )}
          </p>
          {tab.limit != null && (
            <>
              <ProgressBar value={tab.percent} className="mt-3 bg-white" height={7} />
              <div className="mt-2 flex justify-between text-12">
                <span className="text-brand">{Math.round(tab.percent * 100)}% of limit used</span>
                <span className="font-semibold text-brand">{money(tab.remaining)} left</span>
              </div>
            </>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button
              size="sm"
              variant="outline"
              icon={Link2}
              className="rounded-full bg-white"
              onClick={() => shareTab(tab)}
            >
              Share tab link
            </Button>
            {isHost && open ? (
              <Button
                size="sm"
                variant="outline"
                icon={Gauge}
                className="rounded-full bg-white"
                onClick={() => setSheet('limit')}
              >
                Update tab limit
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="rounded-full bg-white" to="/bill">
                View bill
              </Button>
            )}
          </div>
        </div>

        {tab.nearLimit && open && (
          <Note icon={TriangleAlert} tone="red">
            {tab.blockOverLimit
              ? `Limit nearly reached. Guests can’t order beyond ${money(tab.limit)}${isHost ? ' — update the limit to keep going.' : ' — ask the host to raise it.'}`
              : `Spending is close to the ${money(tab.limit)} limit.`}
          </Note>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          {[
            [tab.members.length, 'Members'],
            [tab.items, 'Items'],
            [tab.code.replace(/(\d{3})(\d{3})/, '$1 $2'), 'Join code'],
          ].map(([v, l]) => (
            <div key={l} className="rounded-14 border border-line p-3">
              <p className="text-20 font-semibold">{v}</p>
              <p className="text-12 text-ink-2">{l}</p>
            </div>
          ))}
        </div>

        <section>
          <div className="flex items-end justify-between">
            <span>
              <h2 className="text-20 font-medium">Members & orders</h2>
              <p className="text-12 text-ink-2">Tap a member to see what they ordered</p>
            </span>
            {open && (
              <button
                type="button"
                onClick={() => shareTab(tab)}
                className="flex items-center gap-1 text-14 font-medium text-brand"
              >
                <UserPlus size={16} /> Invite
              </button>
            )}
          </div>
          <Card className="mt-3 divide-y divide-line px-3.5">
            {tab.members.map((m) => (
              <MemberOrders
                key={m.id}
                member={m}
                canRemove={isHost && open && !m.you}
                onRemove={() => {
                  setTarget(m);
                  setSheet('remove');
                }}
              />
            ))}
          </Card>
          {tab.removed.length > 0 && (
            <p className="mt-2 text-12 text-ink-3">
              Removed: {tab.removed.map((m) => m.name).join(', ')}
            </p>
          )}
        </section>
      </div>

      {sheet === 'limit' && (
        <LimitSheet open tab={tab} onClose={() => setSheet(null)} onSaved={setTab} />
      )}
      <ConfirmSheet
        open={sheet === 'remove'}
        onClose={() => setSheet(null)}
        title={`Remove ${target?.name}?`}
        icon={null}
        confirmLabel="Remove Member"
        cancelLabel="Keep member"
        loading={busy}
        extra={
          target?.spent ? (
            <Note tone="sand" className="text-left">
              Items {target.name} already ordered ({money(target.spent)}) stay on the tab’s bill.
            </Note>
          ) : null
        }
        onConfirm={async () => {
          setBusy(true);
          setTab(await removeMember(target.id));
          setBusy(false);
          setSheet(null);
          notify(`${target.name} removed from ${tab.name}`);
        }}
      >
        <span className="relative mx-auto -mt-2 mb-2 block w-fit">
          <Avatar name={target?.name || ''} tone={target?.tone} size={64} />
          <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-danger text-12 text-white ring-2 ring-white">
            ×
          </span>
        </span>
        {target?.name} will be removed from {tab.name} and won’t be able to rejoin this tab.
      </ConfirmSheet>
      <ConfirmSheet
        open={sheet === 'close'}
        onClose={() => setSheet(null)}
        icon={LogOut}
        centered={false}
        title={tab.spent > 0 ? `Settle ${tab.name}?` : `Close ${tab.name}?`}
        confirmLabel={tab.spent > 0 ? 'Go to the bill' : 'Close tab'}
        cancelLabel="Keep tab open"
        loading={busy}
        extra={
          <div className="flex w-full flex-col gap-3 rounded-14 bg-sand p-4">
            <KeyValue label="Members" value={tab.members.length} className="text-15 text-ink-1" />
            <KeyValue label="Items ordered" value={tab.items} className="text-15 text-ink-1" />
            <KeyValue label="Total spent" value={money(tab.spent)} className="text-15 text-ink-1" />
          </div>
        }
        onConfirm={async () => {
          setBusy(true);
          try {
            const next = await closeGroupTab();
            setTab(next);
            if (!next) notify(`${tab.name} closed`);
            navigate(next ? '/bill' : '/menu', { replace: true });
          } catch (err) {
            notify(err.message, { tone: 'error' });
          } finally {
            setBusy(false);
          }
        }}
      >
        {tab.spent > 0
          ? 'You settle the tab from Bills once all the food is served: pay it all, split it equally, by what each person ordered, or your own way. New orders pause while you settle.'
          : 'Nobody has ordered yet, so the tab simply closes.'}
      </ConfirmSheet>
      <ConfirmSheet
        open={sheet === 'leave'}
        onClose={() => setSheet(null)}
        icon={LogOut}
        title={`Leave ${tab.name}?`}
        confirmLabel="Leave Group Tab"
        cancelLabel="Stay"
        loading={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            await leaveGroupTab();
            await refreshTab();
            notify(`You left ${tab.name}`);
            navigate('/menu', { replace: true });
          } catch (err) {
            notify(err.message, { tone: 'error' });
          } finally {
            setBusy(false);
          }
        }}
      >
        {tab.you?.spent > 0
          ? `You’ve ordered on ${tab.name}, so you can’t leave it — your orders are paid when ${tab.hostName.split(' ')[0]} settles.`
          : `You haven’t ordered on ${tab.name} yet, so you can leave and order on your own.`}
      </ConfirmSheet>
    </Page>
  );
}
