import { Clock } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { AppleMark, GoogleMark } from '@/components/brand/Logo';
import { BackButton } from '@/components/layout/Page';
import { Button, CodeInput, TextField } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { mmss, useCountdown } from '@/hooks/useCountdown';
import { continueAsGuest, sendOtp, socialSignIn, verifyOtp } from '@/services/auth';
import { formatPhone } from '@/utils/format';
import { notify } from '@/utils/notify';

function AuthFrame({ children, footer, back = '/welcome' }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white px-6 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="py-2">
        <BackButton fallback={back} />
      </div>
      <div className="flex flex-1 flex-col pt-8">{children}</div>
      {footer}
    </div>
  );
}

/** Where to go after sign-in: back to the page that asked (e.g. Group Tab), or into onboarding. */
function useAfterAuth() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { refreshAll } = useApp();
  return async (isNew) => {
    await refreshAll();
    const next = params.get('next');
    if (isNew)
      navigate(`/permissions/location${next ? `?next=${encodeURIComponent(next)}` : ''}`, {
        replace: true,
      });
    else navigate(next || '/home', { replace: true });
  };
}

/** 03 · Login — mobile number, Google / Apple, or continue as guest. */
export function LoginPage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { refreshSession } = useApp();
  const after = useAfterAuth();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const valid = phone.replace(/\D/g, '').length === 10;

  const submit = async (e) => {
    e.preventDefault();
    setBusy('otp');
    setError('');
    try {
      await sendOtp(phone);
      navigate(`/login/verify${search}`, { state: { phone } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const social = async (provider) => {
    setBusy(provider);
    try {
      const res = await socialSignIn(provider);
      await after(res.isNew);
    } catch (err) {
      notify(err.message, { tone: 'error' });
      setBusy(null);
    }
  };

  const guest = async () => {
    setBusy('guest');
    await continueAsGuest();
    await refreshSession();
    navigate('/permissions/location?guest=1', { replace: true });
  };

  return (
    <AuthFrame>
      <form onSubmit={submit} className="flex flex-1 flex-col">
        <h1 className="text-32 leading-[42px] text-ink-1">Enter your mobile number</h1>
        <p className="mt-3 text-16 text-ink-2">We’ll send you a verification code</p>
        <TextField
          className="mt-8"
          aria-label="Mobile number"
          prefix="+91"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="Phone number"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, '').slice(0, 11))}
          error={error}
          autoFocus
        />
        <div className="mt-auto flex flex-col gap-5 pt-10">
          <Button type="submit" block disabled={!valid} loading={busy === 'otp'}>
            Send OTP
          </Button>
          <div className="flex items-center gap-3 text-13 text-ink-2">
            <span className="h-px flex-1 bg-line" />
            or continue with
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => social('google')}
              loading={busy === 'google'}
              className="text-ink-1"
            >
              <GoogleMark size={16} /> Google
            </Button>
            <Button
              variant="outline"
              onClick={() => social('apple')}
              loading={busy === 'apple'}
              className="text-ink-1"
            >
              <AppleMark size={18} /> Apple
            </Button>
          </div>
          <button
            type="button"
            onClick={guest}
            disabled={Boolean(busy)}
            className="h-10 text-16 font-medium text-brand"
          >
            Continue as Guest
          </button>
          <p className="text-center text-12 text-ink-2">
            By continuing, you agree to Quavio’s{' '}
            <Link to="/legal/terms" className="text-brand underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/legal/privacy" className="text-brand underline">
              Privacy Policy
            </Link>
          </p>
        </div>
      </form>
    </AuthFrame>
  );
}

/** 04 · OTP — six boxes, 30s resend timer. Any code works in mock mode (000000 shows the error). */
export function OtpPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const after = useAfterAuth();
  const phone = state?.phone || '';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(() => Date.now() + 30000);
  const left = useCountdown(resendAt);

  if (!phone) {
    return (
      <AuthFrame back="/login">
        <h1 className="text-28 text-ink-1">Verify your number</h1>
        <p className="mt-3 text-15 text-ink-2">Start again by entering your mobile number.</p>
        <Button className="mt-6 self-start" onClick={() => navigate('/login', { replace: true })}>
          Enter number
        </Button>
      </AuthFrame>
    );
  }

  const verify = async (value = code) => {
    setBusy(true);
    setError('');
    try {
      const res = await verifyOtp(phone, value);
      await after(res.isNew);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const resend = async () => {
    await sendOtp(phone);
    setResendAt(Date.now() + 30000);
    setCode('');
    notify(`New code sent to ${formatPhone(phone)}`);
  };

  return (
    <AuthFrame
      back="/login"
      footer={
        <div className="flex flex-col gap-6">
          <Button block onClick={() => verify()} disabled={code.length !== 6} loading={busy}>
            Verify
          </Button>
          <p className="text-center text-15 text-ink-2">
            Didn’t receive the code?{' '}
            <button
              type="button"
              onClick={resend}
              disabled={left > 0}
              className="text-brand underline disabled:text-ink-3 disabled:no-underline"
            >
              Resend
            </button>
          </p>
        </div>
      }
    >
      <h1 className="text-32 leading-[40px] text-ink-1">Verify your number</h1>
      <p className="mt-3 text-15 text-ink-2">
        Enter the 6-digit code sent to{' '}
        <span className="font-semibold text-ink-1">{formatPhone(phone)}</span>
      </p>
      <CodeInput
        className="mt-8"
        value={code}
        onChange={(v) => {
          setCode(v);
          setError('');
          if (v.length === 6) verify(v);
        }}
        error={Boolean(error)}
        autoFocus
      />
      {error && (
        <p className="mt-3 text-13 text-danger" role="alert">
          {error}
        </p>
      )}
      <p className="mt-6 flex items-center gap-2 text-15 text-ink-2">
        <Clock size={18} aria-hidden />
        {left > 0 ? (
          <span>
            Resend OTP in <span className="font-semibold text-brand">{mmss(left)}</span>
          </span>
        ) : (
          'You can request a new code now'
        )}
      </p>
    </AuthFrame>
  );
}
