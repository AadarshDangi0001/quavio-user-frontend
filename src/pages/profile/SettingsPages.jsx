import {
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Download,
  Gift,
  House,
  Mail,
  MessageCircle,
  Moon,
  Phone,
  Smartphone,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import RequireAuth from '@/components/layout/RequireAuth';
import {
  Button,
  ConfirmSheet,
  EmptyState,
  ErrorState,
  IconBubble,
  Sheet,
  Skeleton,
  Switch,
  TextField,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import {
  exportData,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationSettings,
  updatePreferences,
  updatePrivacy,
} from '@/services/profile';
import { cn } from '@/utils/cx';
import { ago } from '@/utils/format';
import { notify } from '@/utils/notify';

const STREAM_OPTIONS = ['Enabled', 'Critical Only', 'Always On', 'Off'];

/** 11 · Notification Settings. */
export function NotificationSettingsPage() {
  const { user, refreshSession } = useApp();
  const [s, setS] = useState(() => user?.notifications);
  const [pick, setPick] = useState(null);
  const [quiet, setQuiet] = useState(false);
  const save = async (next) => {
    setS(next);
    await updateNotificationSettings(next);
    refreshSession();
  };
  if (!s) return <RequireAuth title="Notifications">{null}</RequireAuth>;
  const streams = [
    ['offers', 'Welcome & Venue Offers'],
    ['orders', 'Order Confirmations'],
    ['bills', 'Bill & Payment'],
  ];
  const fmt = (t) => {
    const [h] = t.split(':').map(Number);
    return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  };
  return (
    <RequireAuth title="Notifications">
      <Page>
        <PageHeader title="Notifications" fallback="/profile" />
        <div className="flex flex-col gap-4 px-5 pt-2">
          <div className="flex items-center gap-4 rounded-16 bg-mint px-4 py-4">
            <span className="flex-1">
              <span className="block text-16 font-semibold text-brand">
                Master Push Notifications
              </span>
              <span className="text-12 text-ink-2">Enable globally on this device</span>
            </span>
            <Switch
              checked={s.master}
              onChange={(v) => save({ ...s, master: v })}
              label="Master push notifications"
            />
          </div>
          <button
            type="button"
            onClick={() => setQuiet(true)}
            disabled={!s.master}
            className="flex items-center gap-3 rounded-14 border border-line px-4 py-4 text-left disabled:opacity-50"
          >
            <House size={20} className="text-ink-2" aria-hidden />
            <span className="flex-1 text-16 font-medium">Quiet Hours</span>
            <span className="text-15 font-semibold text-brand">
              {s.quietHours.enabled ? `${fmt(s.quietHours.from)} - ${fmt(s.quietHours.to)}` : 'Off'}
            </span>
          </button>
          <h2 className="mt-3 t-overline text-14 text-ink-1">Notification streams</h2>
          <div
            className={cn(
              'divide-y divide-line rounded-14 border border-line',
              !s.master && 'opacity-50',
            )}
          >
            {streams.map(([k, label]) => (
              <button
                key={k}
                type="button"
                disabled={!s.master}
                onClick={() => setPick(k)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left"
              >
                <span className="text-15 font-medium">{label}</span>
                <span
                  className={cn(
                    'flex items-center gap-1 text-13',
                    s.streams[k] === 'Enabled' || s.streams[k] === 'Off'
                      ? 'text-ink-3'
                      : 'font-semibold text-brand',
                  )}
                >
                  {s.streams[k]} <ChevronDown size={14} />
                </span>
              </button>
            ))}
          </div>
          {!s.master && (
            <p className="text-13 text-ink-2">
              Turn on push notifications to get order and bill updates.
            </p>
          )}
        </div>
        <Sheet
          open={Boolean(pick)}
          onClose={() => setPick(null)}
          title={streams.find(([k]) => k === pick)?.[1]}
        >
          <div className="flex flex-col divide-y divide-line">
            {STREAM_OPTIONS.filter((o) => !(pick === 'bills' && o === 'Off')).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => {
                  save({ ...s, streams: { ...s.streams, [pick]: o } });
                  setPick(null);
                }}
                className="flex items-center justify-between py-3.5 text-left text-15"
              >
                {o}
                {s.streams[pick] === o && <Check size={18} className="text-brand" />}
              </button>
            ))}
          </div>
          {pick === 'bills' && (
            <p className="mt-2 text-12 text-ink-3">Payment receipts can’t be turned off.</p>
          )}
        </Sheet>
        {quiet && (
          <QuietHoursSheet
            value={s.quietHours}
            onClose={() => setQuiet(false)}
            onSave={(q) => save({ ...s, quietHours: q })}
          />
        )}
      </Page>
    </RequireAuth>
  );
}

function QuietHoursSheet({ value, onClose, onSave }) {
  const [q, setQ] = useState(value);
  return (
    <Sheet
      open
      onClose={onClose}
      title="Quiet Hours"
      subtitle="We’ll hold non-urgent alerts during these hours. Order and bill updates still come through."
      footer={
        <Button
          block
          onClick={() => {
            onSave(q);
            onClose();
          }}
        >
          Save
        </Button>
      }
    >
      <div className="flex items-center justify-between">
        <span className="text-15">Enable quiet hours</span>
        <Switch
          checked={q.enabled}
          onChange={(v) => setQ({ ...q, enabled: v })}
          label="Enable quiet hours"
        />
      </div>
      <div className={cn('mt-4 grid grid-cols-2 gap-3', !q.enabled && 'opacity-50')}>
        <TextField
          label="From"
          type="time"
          value={q.from}
          disabled={!q.enabled}
          onChange={(e) => setQ({ ...q, from: e.target.value })}
        />
        <TextField
          label="To"
          type="time"
          value={q.to}
          disabled={!q.enabled}
          onChange={(e) => setQ({ ...q, to: e.target.value })}
        />
      </div>
    </Sheet>
  );
}

/** 12 · Privacy & Data. */
export function PrivacyPage() {
  const navigate = useNavigate();
  const { user, refreshSession } = useApp();
  const [p, setP] = useState(() => user?.privacy || { diningShare: true, location: false });
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  const toggle = async (key) => {
    const next = { ...p, [key]: !p[key] };
    setP(next);
    await updatePrivacy(next);
    refreshSession();
  };
  return (
    <RequireAuth title="Privacy & Data">
      <Page>
        <PageHeader title="Privacy & Data" fallback="/profile" />
        <div className="flex flex-col gap-4 px-5 pt-2">
          <div className="flex gap-3 rounded-16 border border-cream-line/60 bg-[#fbf7f0] p-4">
            <span className="w-[120px] shrink-0 text-14 font-semibold">Data Visibility Rule</span>
            <span className="text-13 text-ink-2">
              Host venues can only access verified allergy indicators, current table location, and
              learned cuisine preferences. Raw payment credentials are never shared.
            </span>
          </div>
          <div className="divide-y divide-line rounded-14 border border-line">
            {[
              ['diningShare', 'Dining Preferences Share', 'Shared', 'Private'],
              ['location', 'Live Location Tracking', 'On', 'Off'],
            ].map(([k, label, on, off]) => (
              <div key={k} className="flex items-center gap-3 px-4 py-3">
                <span className="flex-1 text-15 font-medium">{label}</span>
                <span className={cn('text-13', p[k] ? 'font-semibold text-brand' : 'text-ink-3')}>
                  {p[k] ? on : off}
                </span>
                <Switch checked={p[k]} onChange={() => toggle(k)} label={label} />
              </div>
            ))}
          </div>
          <Button
            block
            icon={Download}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              const r = await exportData();
              setBusy(false);
              notify(`We’ll email your data to ${r.email} within 24 hours`);
            }}
          >
            Export My Data
          </Button>
          <hr className="border-line" />
          <p className="text-13 text-ink-2">
            This action requires active mobile OTP verification and will immediately terminate
            active credits.
          </p>
          <Button block variant="danger" onClick={() => setDel(true)}>
            Delete Account & Data
          </Button>
        </div>
        <ConfirmSheet
          open={del}
          onClose={() => setDel(false)}
          title="Delete account & data?"
          confirmLabel="Continue"
          confirmVariant="dangerSolid"
          onConfirm={() => navigate('/profile/edit')}
        >
          You’ll confirm with an OTP on the next screen. Unused Quavio Cards and savings history
          will be lost.
        </ConfirmSheet>
      </Page>
    </RequireAuth>
  );
}

const LANGUAGES = [
  ['English', 'English'],
  ['हिन्दी', 'Hindi'],
  ['मराठी', 'Marathi'],
  ['ಕನ್ನಡ', 'Kannada'],
  ['தமிழ்', 'Tamil'],
  ['తెలుగు', 'Telugu'],
];

function ChoicePage({ title, options, value, onPick }) {
  return (
    <Page>
      <PageHeader title={title} fallback="/profile" />
      <div className="mx-5 mt-2 divide-y divide-line rounded-14 border border-line">
        {options.map(({ key, label, sub, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => onPick(key)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
          >
            {Icon && <Icon size={20} className="text-ink-2" aria-hidden />}
            <span className="flex-1">
              <span className="block text-16">{label}</span>
              {sub && <span className="text-12 text-ink-3">{sub}</span>}
            </span>
            {value === key && <Check size={20} className="text-brand" aria-label="Selected" />}
          </button>
        ))}
      </div>
    </Page>
  );
}

/** Language (missing in design). */
export function LanguagePage() {
  const { user, refreshSession } = useApp();
  return (
    <RequireAuth title="Language">
      <ChoicePage
        title="Language"
        value={user?.preferences.language}
        options={LANGUAGES.map(([label, key]) => ({ key, label, sub: label === key ? null : key }))}
        onPick={async (language) => {
          await updatePreferences({ language });
          await refreshSession();
          notify(
            language === 'English'
              ? 'Language set to English'
              : `${language} is coming soon — menus stay in English for now`,
          );
        }}
      />
    </RequireAuth>
  );
}

/** Theme (missing in design). */
export function ThemePage() {
  const { user, refreshSession } = useApp();
  return (
    <RequireAuth title="Theme">
      <ChoicePage
        title="Theme"
        value={user?.preferences.theme}
        options={[
          { key: 'Light', label: 'Light', icon: Sun },
          { key: 'Dark', label: 'Dark', sub: 'Coming soon', icon: Moon },
          { key: 'System', label: 'Match device', icon: Smartphone },
        ]}
        onPick={async (theme) => {
          await updatePreferences({ theme });
          await refreshSession();
          notify(theme === 'Dark' ? 'Dark theme is coming soon' : `Theme set to ${theme}`);
        }}
      />
    </RequireAuth>
  );
}

const FAQ = [
  [
    'How do I start ordering?',
    'Scan the Quavio QR code on your table. The menu opens for that table and everything you order is sent to the kitchen.',
  ],
  [
    'What is a Group Tab?',
    'One shared order for your table. The host starts the tab, sets an optional spending limit and settles the bill — together, split equally, individually or a custom split.',
  ],
  [
    'How do Quavio Cards work?',
    'Restaurants give you cards as you visit — First Visit, Spark, Treat and more. Redeem them in your cart or on the bill at that venue.',
  ],
  [
    'Can I cancel an order?',
    'Once an order is placed the kitchen starts preparing it, so it can’t be cancelled in the app. Ask your server for help.',
  ],
  [
    'How do I pay at the counter?',
    'On the Bill screen choose “Pay at Counter” and tap Pay. Staff will bring the card machine or collect cash.',
  ],
];

/** Help Center (missing in design). */
export function HelpPage() {
  const [open, setOpen] = useState(0);
  return (
    <Page>
      <PageHeader title="Help Center" fallback="/profile" />
      <div className="flex flex-col gap-5 px-5 pt-2 pb-10">
        <div className="divide-y divide-line rounded-14 border border-line">
          {FAQ.map(([q, a], i) => (
            <div key={q}>
              <button
                type="button"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? -1 : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-15 font-medium"
              >
                {q}
                <ChevronDown
                  size={16}
                  className={cn('shrink-0 transition-transform', open === i && 'rotate-180')}
                />
              </button>
              {open === i && <p className="px-4 pb-4 text-14 text-ink-2">{a}</p>}
            </div>
          ))}
        </div>
        <h2 className="t-overline text-ink-2">Still need help?</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            [MessageCircle, 'Chat', 'https://wa.me/918045678910'],
            [Mail, 'Email', 'mailto:support@quavio.app'],
            [Phone, 'Call', 'tel:+918045678910'],
          ].map(([Icon, label, href]) => (
            <a
              key={label}
              href={href}
              className="flex flex-col items-center gap-2 rounded-14 border border-line py-4 text-14 font-medium hover:bg-mint-2"
            >
              <IconBubble icon={Icon} size={40} />
              {label}
            </a>
          ))}
        </div>
      </div>
    </Page>
  );
}

const KIND_ICON = { offer: Gift, order: Check, service: Bell, payment: CreditCard };

/** 10 · Alerts & Updates (bell). */
export function AlertsPage() {
  const { refreshUnread } = useApp();
  const { data, error, reload, setData } = useApi(() => getNotifications(), []);
  const [now] = useState(() => Date.now());
  const unread = data?.filter((n) => !n.read).length || 0;
  const today = (data || []).filter((n) => now - new Date(n.at) < 864e5);
  const earlier = (data || []).filter((n) => now - new Date(n.at) >= 864e5);
  const Row = (n) => {
    const Icon = KIND_ICON[n.kind] || Bell;
    return (
      <button
        key={n.id}
        type="button"
        onClick={async () => {
          if (!n.read) {
            setData(await markNotificationRead(n.id));
            refreshUnread();
          }
        }}
        className={cn(
          'flex w-full gap-3 rounded-16 border p-4 text-left',
          n.read ? 'border-line' : 'border-[1.5px] border-brand bg-mint-2',
        )}
      >
        <IconBubble icon={Icon} tone={n.read ? 'mint' : 'brand'} size={40} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="text-16 font-semibold">{n.title}</span>
            {!n.read && (
              <span
                className="mt-2 size-2 shrink-0 rounded-full bg-[#e8590c]"
                aria-label="Unread"
              />
            )}
          </span>
          <span className="mt-1 block text-14 text-ink-2">
            {n.code ? (
              <>
                {n.body.split(n.code)[0]}
                <span className="font-bold text-brand">{n.code}</span>
                {n.body.split(n.code)[1]}
              </>
            ) : (
              n.body
            )}
          </span>
          <span className="mt-1 block text-12 text-ink-3">{ago(n.at)}</span>
        </span>
      </button>
    );
  };
  return (
    <Page>
      <PageHeader
        title="Alerts & Updates"
        fallback="/home"
        actions={
          <button
            type="button"
            disabled={!unread}
            onClick={async () => {
              setData(await markAllNotificationsRead());
              refreshUnread();
            }}
            className="h-7 rounded-full border border-brand px-3 text-12 font-semibold text-brand disabled:opacity-40"
          >
            Mark all read
          </button>
        }
      />
      <div className="flex flex-col gap-3 px-4 pb-10">
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <Skeleton className="h-60" />
        ) : !data.length ? (
          <EmptyState icon={Bell} title="You’re all caught up">
            Order updates, offers and receipts show up here.
          </EmptyState>
        ) : (
          <>
            {today.length > 0 && <h2 className="mt-1 t-overline text-15 text-ink-1">Today</h2>}
            {today.map(Row)}
            {earlier.length > 0 && <h2 className="mt-3 t-overline text-15 text-ink-1">Earlier</h2>}
            {earlier.map(Row)}
          </>
        )}
      </div>
    </Page>
  );
}
