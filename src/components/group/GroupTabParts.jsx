import {
  ChevronRight,
  Crown,
  Eye,
  Gauge,
  Hash,
  ShieldCheck,
  Split,
  TriangleAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  Avatar,
  AvatarStack,
  Button,
  Dialog,
  IconBubble,
  KeyValue,
  ProgressBar,
  Sheet,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { closeGroupTab, leaveGroupTab } from '@/services/groupTab';
import { cn } from '@/utils/cx';
import { money } from '@/utils/format';
import { notify } from '@/utils/notify';

export function HostBadge({ className }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] items-center gap-0.5 rounded-4 bg-cream px-1.5 text-10 font-semibold text-cream-ink',
        className,
      )}
    >
      <Crown size={10} aria-hidden /> Host
    </span>
  );
}

/** Dark teal "Friday Night · ₹160 left · Manage" bar shown on the menu while a tab is open (GT-09). */
export function GroupTabBar({ tab, className }) {
  if (!tab || tab.status === 'settled') return null;
  const to = tab.isHost ? '/group-tab/manage' : '/group-tab/active';
  return (
    <Link
      to={to}
      className={cn('flex flex-col gap-2 rounded-14 bg-brand px-3.5 py-3 text-white', className)}
    >
      <span className="flex items-center gap-3">
        <AvatarStack people={tab.members} size={26} />
        <span className="min-w-0 flex-1 truncate text-15 font-medium">{tab.name}</span>
        {tab.limit != null && (
          <span
            className={cn('text-12 font-semibold', tab.nearLimit ? 'text-[#ffb4a2]' : 'text-cream')}
          >
            {money(tab.remaining)} left
          </span>
        )}
        <span className="flex h-7 items-center gap-1 rounded-8 bg-white px-2.5 text-12 font-semibold text-brand">
          {tab.status === 'closed' ? 'View bill' : 'Manage'} <ChevronRight size={14} />
        </span>
      </span>
      {tab.limit != null && (
        <span className="ml-[86px] block h-1 overflow-hidden rounded-full bg-white/20">
          <span
            className="block h-full rounded-full bg-gradient-to-r from-cream to-gold"
            style={{ width: `${tab.percent * 100}%` }}
          />
        </span>
      )}
    </Link>
  );
}

/** "Friday Night is at 92% of its limit" alert card (GT-09). */
export function LimitAlert({ tab, onClose }) {
  if (!tab?.nearLimit || tab.status !== 'open') return null;
  return (
    <div
      role="status"
      className="flex animate-pop-in items-start gap-3 rounded-14 border border-line bg-white p-3 shadow-card"
    >
      <IconBubble icon={TriangleAlert} tone="red" size={36} className="rounded-10" />
      <div className="min-w-0 flex-1">
        <p className="text-14 font-medium text-ink-1">
          {tab.name} is at {Math.round(tab.percent * 100)}% of its limit
        </p>
        <p className="text-12 text-ink-2">
          {money(tab.remaining)} left
          {tab.blockOverLimit
            ? ` · guests can’t order beyond ${money(tab.limit)}`
            : ` of ${money(tab.limit)}`}
        </p>
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="text-ink-3">
        <X size={16} />
      </button>
    </div>
  );
}

/** Tab summary card used on the cart / place-order screens ("Friday Night · Hosted by… · ₹160 left after this order"). */
export function TabSummary({ tab, after = 0, dark, manage }) {
  const left = tab.limit != null ? tab.limit - tab.spent - after : null;
  const pct = tab.limit ? Math.min(1, (tab.spent + after) / tab.limit) : 0;
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-14 p-3.5',
        dark ? 'bg-brand text-white' : 'border border-mint-line bg-mint-2',
      )}
    >
      <div className="flex items-center gap-3">
        <AvatarStack people={tab.members} size={24} />
        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-14 font-medium', dark ? 'text-white' : 'text-brand')}>
            {tab.name}
          </p>
          <p className={cn('truncate text-11', dark ? 'text-white/70' : 'text-ink-2')}>
            {tab.isHost ? 'You’re the host' : `Hosted by ${tab.hostName.split(' ')[0]}`} ·{' '}
            {tab.members.length} members
          </p>
        </div>
        {manage && (
          <Link
            to="/group-tab/manage"
            className={cn(
              'flex h-7 items-center gap-1 rounded-full px-3 text-12 font-semibold',
              dark ? 'bg-gold text-white' : 'border border-line bg-white text-ink-1',
            )}
          >
            Manage <ChevronRight size={13} />
          </Link>
        )}
      </div>
      {tab.limit != null && (
        <>
          <div className="flex justify-between text-11">
            <span className={dark ? 'text-white/70' : 'text-ink-2'}>Limit {money(tab.limit)}</span>
            <span
              className={cn(
                'font-semibold',
                left < 0 ? 'text-danger' : dark ? 'text-cream' : 'text-[#e8590c]',
              )}
            >
              {left < 0
                ? `${money(-left)} over the limit`
                : `${money(left)} left${after ? ' after this order' : ''}`}
            </span>
          </div>
          <ProgressBar value={pct} tone="grad" height={4} className={dark ? 'bg-white/20' : ''} />
        </>
      )}
    </div>
  );
}

const PERKS = [
  [Eye, 'Track your spend.', 'Get a clear view of participants and their orders in real time.'],
  [Gauge, 'Set limits on your tab.', 'Set a budget and keep everyone’s orders within your limit.'],
  [
    Split,
    'Pay together or separately.',
    'Choose to pay together, pay individually, or split the bill.',
  ],
];

/** GT-01 · Start a group order. */
export function StartGroupSheet({ open, onClose }) {
  const navigate = useNavigate();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Start a group order"
      footer={
        <div className="grid grid-cols-[1fr_1.6fr] gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onClose();
              navigate('/group-tab/new');
            }}
          >
            Start Group Tab
          </Button>
        </div>
      }
    >
      <h2 className="text-28 font-semibold text-brand">Start a group order</h2>
      <p className="mt-2 text-14 text-ink-2">
        Let everyone add their favourite items to one shared order while the host stays in control.
      </p>
      <p className="mt-4 flex items-center gap-2 rounded-10 bg-cream px-3 py-2.5 text-13 font-medium text-cream-ink">
        <ShieldCheck size={16} aria-hidden /> You stay in control as the host.
      </p>
      <ul className="mt-5 flex flex-col gap-5">
        {PERKS.map(([Icon, title, body]) => (
          <li key={title} className="flex gap-3">
            <IconBubble icon={Icon} size={40} className="rounded-10" />
            <span>
              <span className="block text-15 font-semibold text-ink-1">{title}</span>
              <span className="text-13 text-ink-2">{body}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center gap-3 rounded-14 border border-dashed border-sand-line bg-sand p-3">
        <IconBubble icon={Hash} tone="white" size={36} className="rounded-10" />
        <span className="min-w-0 flex-1">
          <span className="block text-14 font-medium text-ink-1">Joining a friend’s tab?</span>
          <span className="text-11 text-ink-2">Join an existing Group Tab with a code</span>
        </span>
        <Button
          size="xs"
          variant="outline"
          className="rounded-full border-line text-ink-1"
          iconRight={ChevronRight}
          onClick={() => {
            onClose();
            navigate('/group-tab/join');
          }}
        >
          Enter code
        </Button>
      </div>
    </Sheet>
  );
}

/**
 * GT-11 / GT-12 — you can't start or join while you're already on a tab.
 *   code: 'has_open_tab' (you host one) | 'on_other_tab' (you joined someone's)
 */
export function TabConflictSheet({ open, code, onClose, onResolved }) {
  const { tab, refreshTab } = useApp();
  const [busy, setBusy] = useState(false);
  if (!tab) return null;
  const hosting = code === 'has_open_tab';
  const resolve = async () => {
    // People ordered on it: it can't just be closed, it has to be settled.
    if (tab.spent > 0 && (hosting || tab.you?.spent > 0)) {
      notify(
        hosting
          ? `Settle ${tab.name} from Bills first`
          : `You ordered on ${tab.name}, so you stay on it until the host settles`,
        { tone: 'error' },
      );
      return onClose?.();
    }
    setBusy(true);
    try {
      if (hosting) await closeGroupTab();
      else await leaveGroupTab();
      await refreshTab();
      notify(hosting ? `${tab.name} closed` : `You left ${tab.name}`);
      onResolved?.();
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={hosting ? 'You have an open Group Tab' : 'You are on another Group Tab'}
      footer={
        <>
          <Button block onClick={resolve} loading={busy}>
            {hosting ? 'Close current Group Tab & continue' : 'Leave Group Tab & Continue'}
          </Button>
          <Button block variant="outline" onClick={onClose}>
            {hosting ? 'Dismiss' : 'Stay on Current Group Tab'}
          </Button>
        </>
      }
    >
      <IconBubble
        icon={hosting ? TriangleAlert : Users}
        tone={hosting ? 'red' : 'cream'}
        size={52}
        className="rounded-14"
      />
      <h2 className="mt-4 text-22 font-semibold text-ink-1">
        {hosting ? 'You have an open Group Tab' : 'You are on another Group Tab'}
      </h2>
      <p className="mt-2 text-14 text-ink-2">
        {hosting
          ? 'Before creating a new Group Tab, you need to close your current one. Any remaining funds will be released.'
          : 'Before joining or creating a new Group Tab, you need to leave your current one.'}
      </p>
      <div className="mt-4 rounded-14 bg-sand p-3.5">
        <div className="flex items-center gap-3 border-b border-sand-line pb-3">
          <IconBubble icon={Users} size={34} className="rounded-10" />
          <span>
            <span className="block text-15 font-medium text-ink-1">{tab.name}</span>
            <span className="text-11 text-ink-2">
              {hosting
                ? `You’re the host · ${tab.members.length} members`
                : `Hosted by ${tab.hostName.split(' ')[0]} · Table ${tab.table}`}
            </span>
          </span>
        </div>
        {hosting ? (
          <div className="flex flex-col gap-2 pt-3">
            <KeyValue label="Spend total" value={money(tab.spent)} className="text-14" />
            {tab.limit != null && (
              <KeyValue
                label="Remaining limit"
                value={money(tab.remaining)}
                tone="brand"
                className="text-14 [&>span:last-child]:font-semibold"
              />
            )}
          </div>
        ) : (
          <KeyValue
            label="Your orders"
            value={money(tab.you?.spent || 0)}
            className="pt-3 text-14"
          />
        )}
      </div>
      {!hosting && (
        <p className="mt-3 text-12 text-ink-3">
          Items you’ve already ordered stay on {tab.name}’s bill.
        </p>
      )}
    </Sheet>
  );
}

/** GT-13 · You're no longer in a Group Tab. */
export function RemovedDialog({ open, tabName, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} label="You’re no longer in a Group Tab">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-danger-wash text-danger">
        <X size={26} className="rounded-full border-2 border-danger p-0.5" aria-hidden />
      </span>
      <h2 className="mt-4 text-20 font-semibold text-ink-1">You’re no longer in a Group Tab</h2>
      <p className="mt-2 text-14 text-ink-2">
        The host removed you from {tabName}. You can keep ordering on your own, or start a new Group
        Tab.
      </p>
      <Button block className="mt-5" onClick={onClose}>
        OK, got it
      </Button>
    </Dialog>
  );
}

/** Member row used on Manage Tab / GT-04 / place-order screens. */
export function MemberRow({ member, right, sub, onClick, className }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn('flex w-full items-center gap-3 text-left', className)}
    >
      <Avatar name={member.name} tone={member.tone || 'brand'} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-16 font-medium text-ink-1">
          <span className="truncate">
            {member.you ? `${member.name.split(' ')[0]} (you)` : member.name}
          </span>
          {member.role === 'host' && <HostBadge />}
        </span>
        {sub && <span className="block truncate text-12 text-ink-2">{sub}</span>}
      </span>
      {right}
    </Comp>
  );
}

export function InviteEmpty() {
  return (
    <div className="flex items-center gap-3 rounded-14 border border-dashed border-line p-3.5">
      <IconBubble icon={UserPlus} tone="sand" size={40} />
      <span>
        <span className="block text-15 font-medium text-ink-1">No member joined</span>
        <span className="text-12 text-ink-2">
          Share the code or link — friends appear here as they join.
        </span>
      </span>
    </div>
  );
}
