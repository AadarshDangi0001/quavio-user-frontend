import { Check, Clock, Copy, Gauge, Info, Link2, PartyPopper, Pencil, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { InviteEmpty, MemberRow, TabConflictSheet } from '@/components/group/GroupTabParts';
import { BackButton, Page, PageHeader } from '@/components/layout/Page';
import RequireTable from '@/components/layout/RequireTable';
import {
  Button,
  Chip,
  CodeDigits,
  CodeInput,
  Keypad,
  Note,
  Sheet,
  TextField,
  VenueLogo,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { mmss, useCountdown } from '@/hooks/useCountdown';
import { sendOtp, verifyOtp } from '@/services/auth';
import { canStartGroupTab, joinGroupTab, lookupGroupTab, startGroupTab } from '@/services/groupTab';
import { updateProfile } from '@/services/profile';
import { cn } from '@/utils/cx';
import { money } from '@/utils/format';
import { notify } from '@/utils/notify';

const NAMES = ['Friday Night', 'Birthday Treat', 'Team Lunch', 'Date Night', 'Weekend Brunch'];
/** Limit picker used on GT-02 and the Update tab limit sheet (GT-07). */
export function LimitPicker({
  value,
  onChange,
  options,
  current,
  custom,
  onCustom,
  allowNoLimit = true,
  allowCustom = true,
}) {
  const isCustom = value === 'custom';
  const tile = (key, label, hint, selected, onClick, disabled) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        'relative flex h-[62px] flex-col items-center justify-center rounded-14 border text-center transition-colors disabled:opacity-40',
        selected ? 'border-[1.5px] border-brand bg-mint-2' : 'border-line hover:border-ink-3/30',
      )}
    >
      {selected && (
        <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white">
          <Check size={11} strokeWidth={3} />
        </span>
      )}
      <span
        className={cn(
          'text-18 font-semibold',
          selected ? 'text-brand' : 'text-ink-1',
          disabled && 'text-ink-3',
        )}
      >
        {label}
      </span>
      <span className={cn('text-11', selected ? 'text-brand' : 'text-ink-2')}>{hint}</span>
    </button>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2.5">
        {options.map((o) =>
          tile(
            o.value,
            o.label,
            o.value === current ? 'Current' : o.hint,
            value === o.value,
            () => onChange(o.value),
            current != null && o.value <= current,
          ),
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {allowNoLimit &&
          tile('none', 'No Limit', 'Spend freely', value === null, () => onChange(null))}
        {allowCustom &&
          tile('custom', 'Custom Limit', 'Set amount', isCustom, () => onChange('custom'))}
      </div>
      {isCustom && (
        <TextField
          label="Custom limit"
          prefix="₹"
          inputMode="numeric"
          placeholder="e.g. 2500"
          value={custom}
          onChange={(e) => onCustom(e.target.value.replace(/\D/g, '').slice(0, 6))}
          autoFocus
        />
      )}
    </div>
  );
}

/** GT-03 · One quick step — sign in so friends can find your tab. */
function SignInSheet({ open, onClose, onVerified }) {
  const { refreshSession } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [until, setUntil] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = useCountdown(until);

  const send = async () => {
    setError('');
    try {
      await sendOtp(phone);
      setSent(true);
      setUntil(Date.now() + 24000);
    } catch (err) {
      setError(err.message);
    }
  };
  const verify = async () => {
    setBusy(true);
    setError('');
    try {
      await verifyOtp(phone, code);
      if (name.trim())
        await updateProfile({
          firstName: name.trim().split(' ')[0],
          lastName: name.trim().split(' ').slice(1).join(' '),
        });
      await refreshSession();
      await onVerified();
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
      title="One quick step"
      subtitle="Sign in so your friends can find and join your tab."
      footer={
        sent ? (
          <Button block onClick={verify} disabled={code.length !== 6} loading={busy}>
            Verify & Start Group Tab
          </Button>
        ) : (
          <Button
            block
            onClick={send}
            disabled={!name.trim() || phone.replace(/\D/g, '').length !== 10}
          >
            Send OTP
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          label="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          placeholder="Your full name"
        />
        <TextField
          label="Mobile number"
          prefix="+91"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, '').slice(0, 11))}
          disabled={sent}
          placeholder="Phone number"
        />
        {sent && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-14">
              <span className="text-ink-2">Enter the 6-digit OTP</span>
              <button
                type="button"
                disabled={left > 0}
                onClick={send}
                className="font-medium text-brand disabled:text-brand"
              >
                {left > 0 ? `Resend in ${mmss(left).replace(/^00:/, '0:')}` : 'Resend'}
              </button>
            </div>
            <CodeInput value={code} onChange={setCode} autoFocus />
          </div>
        )}
        {error && (
          <p className="text-13 text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

/** GT-02 · Name your Group Tab & set limit. */
export function NewTabPage() {
  const navigate = useNavigate();
  const { signedIn, refreshTab, venue } = useApp();
  const [name, setName] = useState('Friday Night');
  // undefined until the guest picks: then the restaurant's own first choice is used.
  const [picked, setLimit] = useState(undefined);
  const [custom, setCustom] = useState('');
  const [sheet, setSheet] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [busy, setBusy] = useState(false);
  const rules = venue?.groupTab;
  const presets = rules?.limits || [];
  const fallback = presets.includes(2000)
    ? 2000
    : (presets[0] ?? (rules?.allowNoLimit ? null : 'custom'));
  const limit = picked === undefined ? fallback : picked;
  const amount = limit === 'custom' ? Number(custom) || null : limit;

  useEffect(() => {
    canStartGroupTab().catch(
      (err) => err.code && err.code !== 'auth_required' && setConflict(err.code),
    );
  }, []);

  const create = async () => {
    setBusy(true);
    try {
      await startGroupTab({ name, limit: amount });
      await refreshTab();
      navigate('/group-tab/active', { replace: true });
    } catch (err) {
      if (err.code === 'auth_required') setSheet('signin');
      else if (err.code) setConflict(err.code);
      else notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (rules && !rules.enabled) return <Navigate to="/menu" replace />;

  return (
    <RequireTable title="New Group Tab">
      <Page
        footer={
          <Button
            block
            onClick={() => (signedIn ? create() : setSheet('signin'))}
            loading={busy}
            disabled={!name.trim() || (limit === 'custom' && !amount)}
          >
            Start Group Tab
          </Button>
        }
      >
        <PageHeader title="New Group Tab" />
        <div className="flex flex-col gap-5 px-5">
          <div>
            <h1 className="text-24 font-semibold text-ink-1">Name your Group Tab</h1>
            <p className="mt-1 text-14 text-ink-2">
              Pick a name your friends will recognise when they join.
            </p>
          </div>
          <TextField
            label="Group Tab name"
            icon={Pencil}
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 30))}
            className="[&_label]:font-medium [&_label]:text-ink-1"
          />
          <div className="-mt-1 flex flex-wrap gap-2">
            {NAMES.map((n) => (
              <Chip
                key={n}
                selected={name === n}
                onClick={() => setName(n)}
                className={name === n ? 'border-ink bg-ink' : ''}
                icon={null}
              >
                {n}
              </Chip>
            ))}
          </div>
          <hr className="border-line" />
          <div>
            <h2 className="flex items-center gap-2 text-18 font-medium text-ink-1">
              <Gauge size={20} className="text-brand" aria-hidden /> Group Tab Limit
            </h2>
            <p className="mt-1 text-14 text-ink-2">
              {rules?.blockOverLimit === false
                ? 'The limit is a guide: you’ll see the spend against it, but orders aren’t stopped.'
                : 'We automatically prevent guests from ordering beyond the spending limit you set.'}
            </p>
          </div>
          <LimitPicker
            value={limit}
            onChange={setLimit}
            custom={custom}
            onCustom={setCustom}
            options={presets.map((v) => ({ value: v, label: money(v), hint: 'Limit' }))}
            allowNoLimit={rules?.allowNoLimit}
            allowCustom={rules?.allowCustom}
          />
          <Note>
            {amount
              ? `Guests see the ${money(amount)} limit when they join. You can update it anytime from Manage Tab.`
              : 'No spending limit — everyone can order freely. You can add one later from Manage Tab.'}
          </Note>
        </div>
        <SignInSheet
          open={sheet === 'signin'}
          onClose={() => setSheet(null)}
          onVerified={async () => (setSheet(null), create())}
        />
        <TabConflictSheet
          open={Boolean(conflict)}
          code={conflict}
          onClose={() => navigate(-1)}
          onResolved={() => setConflict(null)}
        />
      </Page>
    </RequireTable>
  );
}

/** GT-04 · Your Group Tab is now active — invite people. */
export function TabActivePage() {
  const navigate = useNavigate();
  const { tab, venue } = useApp();
  if (!tab) return <Navigate to="/menu" replace />;
  const share = async () => {
    const url = `${window.location.origin}/group-tab/join?code=${tab.code}`;
    const text = `Join my Group Tab “${tab.name}” at ${venue?.name} — code ${tab.code}`;
    if (navigator.share) await navigator.share({ title: tab.name, text, url }).catch(() => {});
    else {
      navigator.clipboard?.writeText(`${text} ${url}`);
      notify('Invite link copied');
    }
  };
  const others = tab.members.filter((m) => !m.you);
  return (
    <Page
      footer={
        <div className="flex flex-col gap-2">
          <Button block icon={Share2} onClick={share}>
            Share Group tab link
          </Button>
          <Button block variant="ghost" onClick={() => navigate('/menu', { replace: true })}>
            Dismiss
          </Button>
        </div>
      }
    >
      <div className="px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <BackButton fallback="/menu" />
      </div>
      <div className="flex flex-col items-center px-5 text-center">
        <span className="relative flex size-[72px] items-center justify-center rounded-full bg-gradient-to-br from-[#f6c35b] to-gold text-brand-deep shadow-[0_8px_24px_rgb(201_151_63/0.4)]">
          <PartyPopper size={32} strokeWidth={1.75} aria-hidden />
          <span
            className="absolute top-2 -left-12 size-1.5 rounded-full bg-[#f97316]"
            aria-hidden
          />
          <span className="absolute -top-1 -right-10 size-1.5 rounded-full bg-blue" aria-hidden />
          <span className="absolute -right-8 bottom-0 size-2 rounded-full bg-brand" aria-hidden />
          <span
            className="absolute bottom-2 -left-8 size-1.5 rounded-full bg-[#8b5cf6]"
            aria-hidden
          />
        </span>
        <h1 className="mt-5 text-24 font-semibold text-ink-1">
          {tab.isHost ? 'Your Group Tab is now active!' : `You joined ${tab.name}!`}
        </h1>
        <p className="mt-2 text-15 text-ink-2">
          {tab.isHost
            ? 'Invite people to your Group tab.'
            : `Order from the menu — ${tab.hostName.split(' ')[0]} settles the bill.`}
        </p>
      </div>
      <div className="mt-6 flex flex-col gap-5 px-4">
        <div className="rounded-20 bg-gradient-to-br from-brand-3 to-brand p-4 text-white shadow-cta">
          <div className="flex items-start justify-between gap-3">
            <span>
              <span className="text-10 font-bold tracking-widest text-cream uppercase">
                Group tab
              </span>
              <span className="block text-22 font-semibold">{tab.name}</span>
              <span className="text-12 text-white/75">
                Table {tab.table} · {tab.venue?.name}
              </span>
            </span>
            <span className="rounded-10 bg-white/15 px-3 py-1.5 text-right">
              <span className="text-9 block text-[9px] font-semibold tracking-wider text-white/75 uppercase">
                Limit
              </span>
              <span className="text-18 font-semibold">
                {tab.limit != null ? money(tab.limit) : 'None'}
              </span>
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-14 font-medium">Join code (OTP)</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(tab.code);
                notify('Join code copied');
              }}
              className="flex items-center gap-1 text-14 font-medium text-cream"
            >
              <Copy size={14} /> Copy
            </button>
          </div>
          <CodeDigits value={tab.code} className="mt-3" />
          <p className="mt-3 flex items-center gap-1.5 text-12 text-white/80">
            <Clock size={13} aria-hidden /> Friends can join until you close the tab
          </p>
        </div>
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-18 font-medium">Members</h2>
            <span className="text-13 text-ink-2">{tab.members.length} joined</span>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {tab.members
              .filter((m) => m.you)
              .map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  sub={tab.isHost ? 'Host · controls limit & payment' : 'Member'}
                  right={<span className="text-15 font-semibold">{money(m.spent)}</span>}
                />
              ))}
            {others.length ? (
              others.map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  sub={
                    m.role === 'host'
                      ? 'Host · controls limit & payment'
                      : `Joined · ${m.items} items`
                  }
                  right={<span className="text-15 font-semibold">{money(m.spent)}</span>}
                />
              ))
            ) : (
              <InviteEmpty />
            )}
          </div>
        </section>
      </div>
    </Page>
  );
}

/** GT-10 · Join existing Group Tab (enter code). */
export function JoinTabPage() {
  const navigate = useNavigate();
  const { refreshTab, signedIn } = useApp();
  const [params] = useSearchParams();
  // Opened from an invite link (…/group-tab/join?code=123456): the code is filled in.
  const linked = /^\d{6}$/.test(params.get('code') || '') ? params.get('code') : '';
  const [code, setCode] = useState(linked);
  const [found, setFound] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [link, setLink] = useState(false);

  const update = async (v) => {
    setCode(v);
    setError('');
    setFound(null);
    if (v.length === 6) {
      try {
        setFound(await lookupGroupTab(v));
      } catch (err) {
        setError(err.message);
      }
    }
  };

  useEffect(() => {
    if (!linked) return;
    lookupGroupTab(linked).then(setFound, (err) => setError(err.message));
  }, [linked]);

  const join = async () => {
    if (!signedIn)
      return navigate(`/login?next=${encodeURIComponent(`/group-tab/join?code=${code}`)}`);
    setBusy(true);
    try {
      await joinGroupTab(code);
      await refreshTab();
      navigate('/group-tab/active', { replace: true });
    } catch (err) {
      if (err.code) setConflict(err.code);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <RequireTable title="Join Group Tab">
      <div className="flex min-h-dvh flex-col">
        <div className="flex-1 px-5 pt-[max(12px,env(safe-area-inset-top))]">
          <BackButton />
          <h1 className="mt-4 text-28 font-semibold text-ink-1">Join existing Group Tab</h1>
          <p className="mt-2 text-15 text-ink-2">
            Enter the 6-digit code from your host. They can find it on their Group Tab screen.
          </p>
          <CodeInput
            className="mt-6"
            variant="outline"
            value={code}
            onChange={update}
            label="Group Tab join code"
            error={Boolean(error)}
          />
          {error && (
            <p className="mt-2 text-13 text-danger" role="alert">
              {error}
            </p>
          )}
          {found && (
            <div className="mt-4 flex items-center gap-3 rounded-14 border border-mint-line bg-white p-3.5 shadow-soft">
              <VenueLogo initials="BC" size={40} />
              <span className="min-w-0 flex-1">
                <span className="block text-16 font-medium">{found.name}</span>
                <span className="text-12 text-ink-2">
                  Hosted by {found.hostName} · Table {found.table} · {found.joined} joined
                </span>
              </span>
              <span className="flex size-6 items-center justify-center rounded-full bg-brand text-white">
                <Check size={14} strokeWidth={3} />
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setLink(true)}
            className="mt-4 flex items-center gap-2 text-14 font-medium text-brand"
          >
            <Link2 size={16} /> Have an invite link instead? Paste link
          </button>
        </div>
        <div className="sticky bottom-0 frame bg-white pt-3">
          <div className="px-4 pb-3">
            <Button block onClick={join} disabled={!found} loading={busy}>
              Join Group Tab
            </Button>
          </div>
          <Keypad
            onKey={(k) => code.length < 6 && update(code + k)}
            onDelete={() => update(code.slice(0, -1))}
            className="pb-[max(8px,env(safe-area-inset-bottom))]"
          />
        </div>
        <Sheet
          open={link}
          onClose={() => setLink(false)}
          title="Paste invite link"
          subtitle="Paste the invite link or the 6-digit code"
        >
          <PasteLink
            onCode={(c) => {
              setLink(false);
              update(c);
            }}
          />
        </Sheet>
        <TabConflictSheet
          open={Boolean(conflict)}
          code={conflict}
          onClose={() => setConflict(null)}
          onResolved={() => (setConflict(null), join())}
        />
      </div>
    </RequireTable>
  );
}

function PasteLink({ onCode }) {
  const [value, setValue] = useState('');
  const code = value.match(/(\d{6})/)?.[1];
  return (
    <div className="flex flex-col gap-3">
      <TextField
        aria-label="Invite link"
        placeholder="https://quavio.app/t/…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
      />
      <Button block disabled={!code} onClick={() => onCode(code)}>
        Use this link
      </Button>
      <p className="flex items-center gap-1.5 text-12 text-ink-3">
        <Info size={13} /> We only read the 6-digit code from the link.
      </p>
    </div>
  );
}
