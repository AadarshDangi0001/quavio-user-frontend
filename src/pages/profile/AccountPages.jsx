import {
  Camera,
  CreditCard,
  Lock,
  MapPin,
  Pencil,
  Plus,
  ShieldAlert,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import RequireAuth from '@/components/layout/RequireAuth';
import { TastePicker } from '@/components/menu/TastePicker';
import {
  Avatar,
  Badge,
  Button,
  Chip,
  CodeInput,
  ConfirmSheet,
  EmptyState,
  ErrorState,
  IconButton,
  Note,
  RadioDot,
  Segmented,
  Sheet,
  Skeleton,
  Switch,
  TextField,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import {
  addPaymentMethod,
  deleteAccount,
  deleteAddress,
  getAddresses,
  getOrderHistory,
  getPaymentMethods,
  removePaymentMethod,
  saveAddress,
  setDefaultPaymentMethod,
  updatePreferences,
  updateProfile,
} from '@/services/profile';
import { cn } from '@/utils/cx';
import { date, money } from '@/utils/format';
import { notify } from '@/utils/notify';

import { CardSheet } from '../bill/PaymentPages';

const SaveButton = ({ onClick, loading, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled || loading}
    className="px-2 text-16 font-medium text-ink-1 disabled:text-ink-3"
  >
    {loading ? 'Saving…' : 'Save'}
  </button>
);

/** 02 · Manage Profile. */
export function ManageProfilePage() {
  const navigate = useNavigate();
  const { user, refreshSession, refreshAll } = useApp();
  const [form, setForm] = useState(() => ({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    photo: user?.photo || null,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({});
  const [del, setDel] = useState(null);
  const [otp, setOtp] = useState('');
  const dirty =
    user &&
    (form.firstName !== user.firstName ||
      form.lastName !== user.lastName ||
      form.email !== user.email ||
      form.photo !== user.photo);

  const save = async () => {
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email';
    setError(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await updateProfile({ ...form, hadPhoto: Boolean(user.photo) });
      await refreshSession();
      notify('Profile saved');
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <RequireAuth title="Manage Profile">
      <Page>
        <PageHeader
          title="Manage Profile"
          fallback="/profile"
          border
          actions={<SaveButton onClick={save} loading={busy} disabled={!dirty} />}
        />
        {user && (
          <div className="flex flex-col gap-5 px-5 pt-6 pb-10">
            <label className="relative mx-auto flex cursor-pointer flex-col items-center gap-2">
              <Avatar name={`${form.firstName} ${form.lastName}`} size={80} src={form.photo} />
              <span className="absolute top-14 right-0 flex size-7 items-center justify-center rounded-full bg-white text-brand shadow-soft">
                <Camera size={14} />
              </span>
              <span className="text-15 font-medium text-brand">Change Photo</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) =>
                  e.target.files?.[0] &&
                  setForm({ ...form, photo: URL.createObjectURL(e.target.files[0]) })
                }
              />
            </label>
            <div className="flex flex-col gap-4 rounded-20 bg-sand p-5">
              <TextField
                label="First Name"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                error={error.firstName}
                autoComplete="given-name"
              />
              <TextField
                label="Last Name"
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                error={error.lastName}
                autoComplete="family-name"
              />
              <TextField
                label="Email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={error.email}
                autoComplete="email"
              />
              <TextField
                label="Phone"
                value={user.phone}
                readOnly
                hint="This is your login identity"
                icon={Lock}
                inputClassName="text-ink-2"
              />
            </div>
            <div className="grid grid-cols-3 divide-x divide-mint-line rounded-20 bg-mint-2 py-4 text-center">
              {[
                [user.stats.orders, 'Orders'],
                [user.stats.venues, 'Venues'],
                [money(user.stats.spent), 'Spent'],
              ].map(([v, l]) => (
                <div key={l}>
                  <p className="text-20 font-semibold text-brand">{v}</p>
                  <p className="text-12 text-ink-2">{l}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDel('confirm')}
              className="mx-auto mt-4 text-15 text-danger underline"
            >
              Delete Account
            </button>
          </div>
        )}
        <ConfirmSheet
          open={del === 'confirm'}
          onClose={() => setDel(null)}
          icon={Trash2}
          title="Delete your account?"
          confirmLabel="Send verification code"
          confirmVariant="dangerSolid"
          cancelLabel="Keep my account"
          onConfirm={() => setDel('otp')}
        >
          This permanently removes your profile, saved addresses, favourites and unused Quavio
          Cards. Past receipts are kept for tax purposes.
        </ConfirmSheet>
        <Sheet
          open={del === 'otp'}
          onClose={() => setDel(null)}
          title="Confirm with OTP"
          subtitle={`Enter the code sent to +91 ${user?.phone}`}
          footer={
            <Button
              block
              variant="dangerSolid"
              disabled={otp.length !== 6}
              onClick={async () => {
                try {
                  await deleteAccount(otp);
                  await refreshAll();
                  notify('Your account has been deleted');
                  navigate('/welcome', { replace: true });
                } catch (err) {
                  notify(err.message, { tone: 'error' });
                }
              }}
            >
              Delete Account & Data
            </Button>
          }
        >
          <CodeInput value={otp} onChange={setOtp} autoFocus />
        </Sheet>
      </Page>
    </RequireAuth>
  );
}

const ALLERGENS = [
  'Nuts',
  'Gluten',
  'Dairy',
  'Shellfish',
  'Eggs',
  'Soy',
  'Sesame',
  'Peanuts',
  'Wheat',
  'Other',
];
const DIETARY = [
  'Vegetarian',
  'Vegan',
  'Jain',
  'Halal',
  'Kosher',
  'Pescatarian',
  'Gluten-Free',
  'Dairy-Free',
  'No Preference',
];
const SPICE = ['Mild', 'Medium', 'Spicy', 'Extra Spicy'];

/** 04 · Allergies & Diet. */
export function AllergiesPage() {
  const { user, refreshSession } = useApp();
  const p = user?.preferences || {};
  const [allergies, setAllergies] = useState(p.allergies || []);
  const [dietary, setDietary] = useState(p.dietary || []);
  const [spice, setSpice] = useState(p.spice || 'Medium');
  const [busy, setBusy] = useState(false);
  const toggle = (list, set, v) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const save = async () => {
    setBusy(true);
    await updatePreferences({ allergies, dietary, spice });
    await refreshSession();
    setBusy(false);
    notify('Preferences saved');
  };
  return (
    <RequireAuth title="Allergies & Diet">
      <Page
        footer={
          <Button block size="lg" onClick={save} loading={busy} className="tracking-wide">
            SAVE PREFERENCES
          </Button>
        }
      >
        <PageHeader
          title="Allergies & Diet"
          titleClassName="text-brand"
          fallback="/profile"
          border
          actions={<SaveButton onClick={save} loading={busy} />}
        />
        <div className="flex flex-col gap-6 px-5 pt-5">
          <Note icon={ShieldAlert} tone="red">
            Your allergy selections are shared with venues to keep you safe.
          </Note>
          <section>
            <h2 className="t-overline text-ink-1">Your allergies</h2>
            <p className="mt-1 text-14 text-ink-2">
              Select all that apply. Venues will be alerted.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ALLERGENS.map((a) => (
                <Chip
                  key={a}
                  variant="sand"
                  selected={allergies.includes(a)}
                  onClick={() => toggle(allergies, setAllergies, a)}
                >
                  {a}
                </Chip>
              ))}
            </div>
          </section>
          <section>
            <h2 className="t-overline text-ink-1">Dietary preferences</h2>
            <p className="mt-1 text-14 text-ink-2">Helps us personalise your menu.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DIETARY.map((d) => (
                <Chip
                  key={d}
                  variant="sand"
                  selected={dietary.includes(d)}
                  onClick={() =>
                    d === 'No Preference'
                      ? setDietary(dietary.includes(d) ? [] : [d])
                      : setDietary([
                          ...dietary.filter((x) => x !== 'No Preference' && x !== d),
                          ...(dietary.includes(d) ? [] : [d]),
                        ])
                  }
                >
                  {d}
                </Chip>
              ))}
            </div>
          </section>
          <section>
            <h2 className="t-overline text-ink-1">Spice preference</h2>
            <div
              className="mt-3 flex flex-wrap gap-x-5 gap-y-2 rounded-14 bg-sand px-4 py-3.5"
              role="radiogroup"
              aria-label="Spice preference"
            >
              {SPICE.map((s) => (
                <label key={s} className="relative flex cursor-pointer items-center gap-2 text-14">
                  <input
                    type="radio"
                    name="spice"
                    checked={spice === s}
                    onChange={() => setSpice(s)}
                    className="sr-only"
                  />
                  <RadioDot checked={spice === s} className="size-[18px] [&>span]:size-2.5" />
                  <span className={spice === s ? 'font-semibold text-brand' : 'text-brand-3'}>
                    {s}
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>
      </Page>
    </RequireAuth>
  );
}

/** Profile → Favourite Categories (reuses the onboarding picker). */
export function FavouriteCategoriesPage() {
  const { user, refreshSession } = useApp();
  const [picked, setPicked] = useState(user?.preferences?.favourites || []);
  const [busy, setBusy] = useState(false);
  return (
    <RequireAuth title="Favourite Categories">
      <Page
        footer={
          <Button
            block
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await updatePreferences({ favourites: picked });
              await refreshSession();
              setBusy(false);
              notify('Favourites saved');
            }}
          >
            Save favourites
          </Button>
        }
      >
        <PageHeader title="Favourite Categories" fallback="/profile" />
        <div className="flex flex-col gap-4 px-5">
          <p className="text-15 text-ink-2">
            Pick up to 5 — we use them to suggest dishes and venues you’ll love.
          </p>
          <span className="inline-flex h-7 self-start rounded-8 border border-brand bg-mint px-3 text-14 leading-7 font-medium text-brand">
            {picked.length} of 5 selected
          </span>
          <TastePicker value={picked} onChange={setPicked} />
        </div>
      </Page>
    </RequireAuth>
  );
}

function AddressSheet({ open, onClose, initial, onSaved }) {
  const [a, setA] = useState(() => initial || { label: 'Home', line: '', isDefault: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? 'Edit address' : 'Add New Address'}
      footer={
        <Button
          block
          loading={busy}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              onSaved(await saveAddress(a));
              notify(initial ? 'Address updated' : 'Address added');
              onClose();
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Save address
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          {['Home', 'Office', 'Other'].map((l) => (
            <Chip
              key={l}
              selected={a.label === l || (l === 'Other' && !['Home', 'Office'].includes(a.label))}
              onClick={() => setA({ ...a, label: l })}
            >
              {l}
            </Chip>
          ))}
        </div>
        {!['Home', 'Office'].includes(a.label) && (
          <TextField
            label="Label"
            value={a.label === 'Other' ? '' : a.label}
            placeholder="e.g. Parents’ place"
            onChange={(e) => setA({ ...a, label: e.target.value || 'Other' })}
          />
        )}
        <TextField
          label="Full address"
          icon={MapPin}
          value={a.line}
          onChange={(e) => setA({ ...a, line: e.target.value })}
          placeholder="Flat, building, street, area, city, PIN"
          error={error}
        />
        <div className="flex items-center justify-between">
          <span className="text-15">Set as default</span>
          <Switch
            checked={a.isDefault}
            onChange={(v) => setA({ ...a, isDefault: v })}
            label="Set as default address"
          />
        </div>
      </div>
    </Sheet>
  );
}

/** 05 · Saved Addresses. */
export function AddressesPage() {
  const { data, error, reload, setData } = useApi(() => getAddresses(), []);
  const [edit, setEdit] = useState(null);
  const [remove, setRemove] = useState(null);
  return (
    <RequireAuth title="Saved Addresses">
      <Page
        footer={
          <Button block variant="outline" icon={Plus} onClick={() => setEdit('new')}>
            Add New Address
          </Button>
        }
      >
        <PageHeader
          title={
            <span className="flex items-center gap-2 text-brand">
              Saved Addresses{' '}
              {data && (
                <Badge tone="mint" className="rounded-full">
                  {data.length}
                </Badge>
              )}
            </span>
          }
          fallback="/profile"
          border
        />
        <div className="flex flex-col gap-3 px-4 pt-4">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data ? (
            <Skeleton className="h-24" />
          ) : !data.length ? (
            <EmptyState icon={MapPin} title="No saved addresses">
              Add home or office to get receipts and invoices with the right address.
            </EmptyState>
          ) : (
            data.map((a) => (
              <div key={a.id} className="rounded-16 border border-line p-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-18 font-semibold text-brand">{a.label}</h2>
                  {a.isDefault && (
                    <span className="rounded-full border border-brand px-2 text-10 font-semibold text-brand">
                      Default
                    </span>
                  )}
                  <span className="flex-1" />
                  <IconButton
                    icon={Pencil}
                    label={`Edit ${a.label}`}
                    size={34}
                    onClick={() => setEdit(a)}
                  />
                  <IconButton
                    icon={Trash2}
                    label={`Delete ${a.label}`}
                    size={34}
                    className="text-danger"
                    onClick={() => setRemove(a)}
                  />
                </div>
                <p className="mt-2 text-15 text-ink-2">{a.line}</p>
                {!a.isDefault && (
                  <button
                    type="button"
                    onClick={async () => setData(await saveAddress({ ...a, isDefault: true }))}
                    className="mt-2 text-13 font-medium text-brand"
                  >
                    Set as default
                  </button>
                )}
              </div>
            ))
          )}
        </div>
        {edit && (
          <AddressSheet
            open
            initial={edit === 'new' ? null : edit}
            onClose={() => setEdit(null)}
            onSaved={setData}
          />
        )}
        <ConfirmSheet
          open={Boolean(remove)}
          onClose={() => setRemove(null)}
          icon={Trash2}
          title={`Delete ${remove?.label}?`}
          confirmLabel="Delete address"
          confirmVariant="dangerSolid"
          onConfirm={async () => {
            setData(await deleteAddress(remove.id));
            notify('Address deleted');
            setRemove(null);
          }}
        >
          {remove?.line}
        </ConfirmSheet>
      </Page>
    </RequireAuth>
  );
}

/** 09 · Payment Methods. */
export function PaymentMethodsPage() {
  const { data, error, reload, setData } = useApi(() => getPaymentMethods(), []);
  const { data: history } = useApi(() => getOrderHistory(), []);
  const [sheet, setSheet] = useState(null);
  const [kind, setKind] = useState('upi');
  const [upi, setUpi] = useState('');
  const [err, setErr] = useState('');
  const [manage, setManage] = useState(null);

  const add = async (payload) => {
    setErr('');
    try {
      setData(await addPaymentMethod(payload));
      notify('Payment method added');
      setSheet(null);
      setUpi('');
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <RequireAuth title="Payment Methods">
      <Page>
        <PageHeader title="Payment Methods" fallback="/profile" />
        <div className="flex flex-col gap-4 px-5 pt-3">
          <h2 className="t-overline text-14 text-ink-1">Saved methods</h2>
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data ? (
            <Skeleton className="h-20" />
          ) : (
            data.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setManage(m)}
                className={cn(
                  'flex items-center gap-4 rounded-14 border px-5 py-4 text-left',
                  m.isDefault ? 'border-[1.5px] border-brand bg-mint-2' : 'border-line',
                )}
              >
                {m.type === 'card' ? (
                  <span className="h-4 w-6 rounded-[3px] bg-ink" aria-hidden />
                ) : (
                  <Smartphone size={20} className="text-brand" aria-hidden />
                )}
                <span className="flex-1">
                  <span className="block text-16 font-medium">{m.label}</span>
                  {m.isDefault && (
                    <span className="text-12 font-medium text-brand">Default Payment Method</span>
                  )}
                  {m.expiry && !m.isDefault && (
                    <span className="text-12 text-ink-3">Expires {m.expiry}</span>
                  )}
                </span>
              </button>
            ))
          )}
          <p className="flex gap-1.5 rounded-12 bg-cream/60 px-3.5 py-3 text-11 text-ink-2">
            <Lock size={12} className="mt-0.5 shrink-0" aria-hidden /> All transaction credentials
            are tokenized and fully encrypted under strict banking-grade PCI-DSS compliance
            protocols.
          </p>
          <Button block onClick={() => setSheet('add')}>
            Add Payment Method
          </Button>
          <h2 className="mt-4 t-overline text-14 text-ink-1">Recent transaction</h2>
          <div className="flex flex-col divide-y divide-line">
            {(history || []).slice(0, 5).map((h) => (
              <div key={h.id} className="flex items-center gap-3 py-3">
                <CreditCard size={18} className="text-ink-3" aria-hidden />
                <span className="flex-1">
                  <span className="block text-14 font-medium">{h.venue}</span>
                  <span className="text-12 text-ink-3">
                    {date(h.at)} · {h.paidVia}
                  </span>
                </span>
                <span className="text-14 font-semibold">{money(h.total, { decimals: true })}</span>
              </div>
            ))}
          </div>
        </div>
        <Sheet
          open={sheet === 'add'}
          onClose={() => setSheet(null)}
          title="Add Payment Method"
          footer={
            kind === 'upi' ? (
              <Button block disabled={!upi} onClick={() => add({ type: 'upi', handle: upi })}>
                Verify & save UPI ID
              </Button>
            ) : (
              <Button block onClick={() => setSheet('card')}>
                Enter card details
              </Button>
            )
          }
        >
          <Segmented
            value={kind}
            onChange={setKind}
            options={[
              { value: 'upi', label: 'UPI ID' },
              { value: 'card', label: 'Card' },
            ]}
          />
          {kind === 'upi' ? (
            <TextField
              className="mt-4"
              label="UPI ID"
              placeholder="name@okaxis"
              value={upi}
              onChange={(e) => setUpi(e.target.value.trim())}
              error={err}
              autoFocus
            />
          ) : (
            <p className="mt-4 text-14 text-ink-2">
              Visa, Mastercard and RuPay credit and debit cards are supported. Your card is
              tokenized — Quavio never stores the full number.
            </p>
          )}
        </Sheet>
        <CardSheet
          open={sheet === 'card'}
          onClose={() => setSheet(null)}
          title="Add card"
          cta="Save card"
          onUse={(_, c) => add({ type: 'card', number: c.number, expiry: c.expiry })}
        />
        <Sheet open={Boolean(manage)} onClose={() => setManage(null)} title={manage?.label}>
          <div className="flex flex-col gap-3">
            {!manage?.isDefault && (
              <Button
                block
                variant="outline"
                onClick={async () => {
                  setData(await setDefaultPaymentMethod(manage.id));
                  notify('Default payment method updated');
                  setManage(null);
                }}
              >
                Make default
              </Button>
            )}
            <Button
              block
              variant="danger"
              icon={Trash2}
              onClick={async () => {
                setData(await removePaymentMethod(manage.id));
                notify('Payment method removed');
                setManage(null);
              }}
            >
              Remove
            </Button>
          </div>
        </Sheet>
      </Page>
    </RequireAuth>
  );
}
