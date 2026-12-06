import { useEffect, useRef, useState } from 'react';

import { env } from '@/config/env';

/* Google Identity Services: loads Google's script once and renders its own button. */
let gsiPromise = null;
function loadGsi() {
  gsiPromise ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google);
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve(window.google);
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

/** Latest credential handler; GSI is initialised once per page, so it calls through this. */
let onGoogleCredential = () => {};

/**
 * "Continue with Google". Calls onCredential(idToken).
 * Renders nothing unless VITE_GOOGLE_CLIENT_ID is set (it must match the backend's GOOGLE_CLIENT_ID).
 */
export default function GoogleButton({ onCredential, text = 'continue_with' }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onGoogleCredential = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!env.googleClientId) return undefined;
    let cancelled = false;
    loadGsi()
      .then((google) => {
        if (cancelled || !ref.current) return;
        google.accounts.id.initialize({
          client_id: env.googleClientId,
          callback: (res) => res.credential && onGoogleCredential(res.credential),
        });
        google.accounts.id.renderButton(ref.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: 340,
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!env.googleClientId) return null;
  if (failed)
    return (
      <p className="text-center text-12 text-danger">
        Google sign-in couldn’t load. Use your mobile number instead.
      </p>
    );
  return <div ref={ref} className="flex min-h-11 justify-center" />;
}
