import { Bell, Camera, MapPin, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { SuccessBurst } from '@/components/layout/Celebrate';
import { BackButton } from '@/components/layout/Page';
import { TastePicker } from '@/components/menu/TastePicker';
import { Button, Chip, IconBubble, RadioDot, TextField } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { completeOnboarding } from '@/services/auth';
import { updatePreferences, updateProfile } from '@/services/profile';
import { cn } from '@/utils/cx';
import { notify } from '@/utils/notify';

function SetupFrame({ children, footer, back = true, className }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white px-6 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="h-12 py-2">{back && <BackButton />}</div>
      <div className={cn('flex flex-1 flex-col', className)}>{children}</div>
      <div className="flex flex-col gap-3 pt-6">{footer}</div>
    </div>
  );
}

const PERMISSIONS = {
  location: {
    icon: MapPin,
    title: 'Find nearby venues',
    body: 'Quavio uses your location to show you nearby premium cafés and restaurants. We never track you in the background – only when you ask us to find places near you.',
    cta: 'Allow Location',
    next: 'camera',
    ask: () =>
      new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(false);
        navigator.geolocation.getCurrentPosition(
          () => resolve(true),
          () => resolve(false),
          { timeout: 8000 },
        );
      }),
  },
  camera: {
    icon: Camera,
    title: 'Scan tables instantly',
    body: 'Quavio uses your camera to scan the QR codes on tables – that’s how every session begins. We never access your camera otherwise.',
    cta: 'Allow Camera',
    next: 'notifications',
    ask: async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        return true;
      } catch {
        return false;
      }
    },
  },
  notifications: {
    icon: Bell,
    title: 'Stay updated on your orders',
    body: 'Quavio sends you updates when your food is being prepared, almost ready, and delivered. You can turn this off anytime.',
    cta: 'Allow Notifications',
    next: null,
    ask: async () => {
      if (!('Notification' in window)) return false;
      return (await Notification.requestPermission()) === 'granted';
    },
  },
};

/** 06–08 · Allow Location / Camera / Notifications. */
export function PermissionPage() {
  const { kind } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signedIn, onboarded } = useApp();
  const [busy, setBusy] = useState(false);
  const p = PERMISSIONS[kind];
  if (!p) return <Navigate to="/permissions/location" replace />;

  const next = () => {
    const qs = params.toString() ? `?${params}` : '';
    if (p.next) return navigate(`/permissions/${p.next}${qs}`, { replace: true });
    if (signedIn && !onboarded) return navigate(`/onboarding/favourites${qs}`, { replace: true });
    navigate(params.get('next') || '/home', { replace: true });
  };

  const allow = async () => {
    setBusy(true);
    const ok = await p.ask();
    setBusy(false);
    if (!ok) notify('Permission not granted — you can change this in Settings', { tone: 'error' });
    next();
  };

  const Icon = p.icon;
  return (
    <SetupFrame
      back={false}
      className="items-center justify-center text-center"
      footer={
        <>
          <Button block onClick={allow} loading={busy}>
            {p.cta}
          </Button>
          <button type="button" onClick={next} className="h-10 text-16 font-medium text-brand">
            Skip for now
          </button>
        </>
      }
    >
      <span className="flex size-[120px] items-center justify-center rounded-full bg-sand-2 text-brand">
        <Icon size={48} strokeWidth={1.5} aria-hidden />
      </span>
      <h1 className="mt-12 text-32 leading-[38px] font-semibold text-brand">{p.title}</h1>
      <p className="mt-5 max-w-[340px] text-15 leading-6 text-ink-2">{p.body}</p>
      <div
        className="mt-8 flex gap-1.5"
        aria-label={`Step ${Object.keys(PERMISSIONS).indexOf(kind) + 1} of 3`}
      >
        {Object.keys(PERMISSIONS).map((k) => (
          <span
            key={k}
            className={cn('h-1.5 rounded-full', k === kind ? 'w-6 bg-brand' : 'w-1.5 bg-sand-line')}
          />
        ))}
      </div>
    </SetupFrame>
  );
}

const nextStep = (params, path) => `${path}${params.toString() ? `?${params}` : ''}`;

/** 09 · What do you love? */
export function FavouritesOnboardingPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useApp();
  const [picked, setPicked] = useState(user?.preferences?.favourites || []);
  const [busy, setBusy] = useState(false);
  const go = async (save) => {
    setBusy(save);
    if (save) await updatePreferences({ favourites: picked });
    navigate(nextStep(params, '/onboarding/profile'));
  };
  return (
    <SetupFrame
      footer={
        <>
          <Button block onClick={() => go(true)} loading={busy} disabled={!picked.length}>
            Continue
          </Button>
          <button
            type="button"
            onClick={() => go(false)}
            className="h-10 text-16 font-medium text-brand"
          >
            Skip for now
          </button>
        </>
      }
    >
      <h1 className="text-32 leading-[40px] font-semibold text-brand">What do you love?</h1>
      <p className="mt-3 text-16 text-ink-2">
        Pick up to 5 favourites – we’ll learn the rest over time.
      </p>
      <span
        className="mt-4 inline-flex h-7 self-start rounded-8 border border-brand bg-mint px-3 text-14 leading-7 font-medium text-brand"
        aria-live="polite"
      >
        {picked.length} of 5 selected
      </span>
      <div className="mt-6">
        <TastePicker value={picked} onChange={setPicked} />
      </div>
      <p className="mt-8 text-center text-13 text-ink-2">
        Quavio will pair your 5 favourites with the venue’s most popular categories.
      </p>
    </SetupFrame>
  );
}

/** Create your profile — first name required, last name and email optional. */
export function CreateProfilePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, refreshSession } = useApp();
  const [form, setForm] = useState({
    firstName: user?.firstName === 'Priyansh' ? '' : user?.firstName || '',
    lastName: '',
    email: '',
  });
  const [error, setError] = useState({});
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null);

  const submit = async (e) => {
    e?.preventDefault();
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = 'Please enter your first name';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email))
      errs.email = 'That email doesn’t look right';
    setError(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    await updateProfile({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      ...(form.email ? { email: form.email.trim() } : {}),
      photo,
    });
    await refreshSession();
    navigate(nextStep(params, '/onboarding/diet'));
  };

  return (
    <SetupFrame
      footer={
        <>
          <Button block onClick={submit} loading={busy}>
            Continue
          </Button>
          <button
            type="button"
            onClick={() => navigate(nextStep(params, '/onboarding/diet'))}
            className="h-10 text-16 font-medium text-brand"
          >
            Skip for now
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col">
        <h1 className="text-32 leading-[40px] text-ink-1">Create your profile</h1>
        <p className="mt-3 text-16 text-ink-2">
          Let’s get to know you and make every visit feel a little more personal.
        </p>
        <label className="relative mx-auto mt-8 flex cursor-pointer flex-col items-center gap-2">
          <span className="flex size-20 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-dashed border-brand bg-mint-2 text-brand">
            {photo ? (
              <img src={photo} alt="" className="size-full object-cover" />
            ) : (
              <Camera size={24} aria-hidden />
            )}
          </span>
          <span className="text-15 font-medium text-brand">
            {photo ? 'Change Photo' : 'Add Photo'}
          </span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setPhoto(URL.createObjectURL(f));
            }}
          />
        </label>
        <div className="mt-8 flex flex-col gap-5">
          <TextField
            label="First name (required)"
            placeholder="Enter your first name"
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            error={error.firstName}
            autoComplete="given-name"
          />
          <TextField
            label="Last name (optional)"
            placeholder="Enter your last name"
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            autoComplete="family-name"
          />
          <TextField
            label="Email (optional)"
            type="email"
            placeholder="Enter your email address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={error.email}
            hint="For digital receipts and account recovery."
            autoComplete="email"
          />
        </div>
        <button type="submit" className="hidden" />
      </form>
    </SetupFrame>
  );
}

const DIETS = [
  { id: 'veg', label: 'Vegetarian', dot: 'bg-brand' },
  { id: 'nonveg', label: 'Non-Vegetarian', dot: 'bg-danger' },
  { id: 'egg', label: 'Eggetarian', dot: 'bg-egg' },
  { id: 'vegan', label: 'Vegan' },
];
const ALLERGIES = ['Peanuts', 'Tree Nuts', 'Dairy', 'Gluten', 'Shellfish', 'Soy', 'Eggs', 'Fish'];

/** Dietary Preferences — diet radio + allergy chips. */
export function DietPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, refreshSession } = useApp();
  const [diet, setDiet] = useState(user?.preferences?.diet || 'nonveg');
  const [allergies, setAllergies] = useState(['Peanuts', 'Dairy']);
  const [busy, setBusy] = useState(false);

  const finish = async (save) => {
    setBusy(save);
    await completeOnboarding({ preferences: save ? { diet, allergies } : {} });
    await refreshSession();
    navigate(nextStep(params, '/onboarding/done'), { replace: true });
  };

  return (
    <SetupFrame
      footer={
        <>
          <Button block onClick={() => finish(true)} loading={busy}>
            Continue
          </Button>
          <button
            type="button"
            onClick={() => finish(false)}
            className="h-10 text-16 font-medium text-brand"
          >
            Skip for now
          </button>
        </>
      }
    >
      <h1 className="text-32 leading-[40px] text-ink-1">Dietary Preferences</h1>
      <p className="mt-2 text-16 text-ink-2">Help us personalise your menu experience</p>
      <fieldset className="mt-8">
        <legend className="t-overline text-ink-1">I am</legend>
        <div className="mt-2 divide-y divide-line">
          {DIETS.map((d) => (
            <label key={d.id} className="relative flex h-12 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name="diet"
                value={d.id}
                checked={diet === d.id}
                onChange={() => setDiet(d.id)}
                className="sr-only"
              />
              {d.dot && <span className={cn('size-2.5 rounded-full', d.dot)} aria-hidden />}
              <span className={cn('flex-1 text-16', d.dot ? 'text-brand' : 'text-brand')}>
                {d.label}
              </span>
              <RadioDot checked={diet === d.id} />
            </label>
          ))}
        </div>
      </fieldset>
      <h2 className="mt-8 text-15 font-semibold text-brand">Allergies</h2>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {ALLERGIES.map((a) => {
          const on = allergies.includes(a);
          return (
            <Chip
              key={a}
              selected={on}
              onClick={() =>
                setAllergies(on ? allergies.filter((x) => x !== a) : [...allergies, a])
              }
            >
              {a}
            </Chip>
          );
        })}
      </div>
    </SetupFrame>
  );
}

/** Screen 3 · Signup Complete. */
export function SignupCompletePage() {
  const { user } = useApp();
  const [params] = useSearchParams();
  return (
    <SetupFrame
      back={false}
      footer={
        <Button block to={params.get('next') || '/home'}>
          Start Exploring
        </Button>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <SuccessBurst />
        <h1 className="mt-6 text-32 text-ink-1">You’re all set!</h1>
        <p className="mt-3 text-16 text-ink-2">Welcome to Quavio, {user?.firstName || 'friend'}</p>
        <div className="mt-10 flex items-center gap-3 rounded-16 border border-sand-line bg-sand px-5 py-4 text-left text-15 text-ink-1">
          <IconBubble icon={UtensilsCrossed} tone="sand" size={36} className="bg-transparent" />
          Scan a QR code at any partner restaurant to start your first dining experience.
        </div>
      </div>
    </SetupFrame>
  );
}
