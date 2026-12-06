import { TOKEN_KEY } from '@/api/client';
import { db, save } from '@/mocks/db';

import { apiError, call } from './request';

/** Current sign-in state. Guests can browse and order but not start a Group Tab. */
export const getSession = () =>
  call(
    () => ({
      signedIn: Boolean(db.auth.token),
      guest: db.auth.guest,
      onboarded: db.auth.onboarded,
      user: db.auth.token ? db.user : null,
    }),
    { url: '/auth/session' },
  );

export const sendOtp = (phone) =>
  call(
    () => {
      const digits = String(phone).replace(/\D/g, '');
      if (digits.length !== 10) throw apiError('Enter a valid 10-digit mobile number');
      db.auth.pendingPhone = digits;
      save();
      return { sentTo: digits, resendIn: 30 };
    },
    { method: 'post', url: '/auth/otp', data: { phone } },
  );

/** Any 6-digit code works in mock mode except 000000 (to see the error state). */
export const verifyOtp = (phone, code) =>
  call(
    () => {
      if (!/^\d{6}$/.test(code)) throw apiError('Enter the 6-digit code');
      if (code === '000000') throw apiError('That code is incorrect. Try again.');
      const digits = String(phone || db.auth.pendingPhone).replace(/\D/g, '');
      db.auth.token = `mock.${Date.now()}`;
      db.auth.guest = false;
      if (digits) db.user.phone = digits;
      save();
      localStorage.setItem(TOKEN_KEY, db.auth.token);
      return { token: db.auth.token, user: db.user, isNew: !db.auth.onboarded };
    },
    { method: 'post', url: '/auth/otp/verify', data: { phone, code } },
  );

export const socialSignIn = (provider) =>
  call(
    () => {
      db.auth.token = `mock.${provider}.${Date.now()}`;
      db.auth.guest = false;
      save();
      localStorage.setItem(TOKEN_KEY, db.auth.token);
      return { token: db.auth.token, user: db.user, isNew: !db.auth.onboarded };
    },
    { method: 'post', url: `/auth/${provider}` },
  );

export const continueAsGuest = () =>
  call(
    () => {
      db.auth.guest = true;
      db.auth.token = null;
      save();
      return { guest: true };
    },
    { method: 'post', url: '/auth/guest' },
  );

/** Saves what the guest picked during onboarding and marks it done. */
export const completeOnboarding = (patch = {}) =>
  call(
    () => {
      Object.assign(db.user, patch.profile || {});
      if (patch.profile?.firstName)
        db.user.name = [patch.profile.firstName, patch.profile.lastName].filter(Boolean).join(' ');
      Object.assign(db.user.preferences, patch.preferences || {});
      db.auth.onboarded = true;
      save();
      return db.user;
    },
    { method: 'post', url: '/me/onboarding', data: patch },
  );

export const logout = () =>
  call(
    () => {
      db.auth.token = null;
      db.auth.guest = false;
      save();
      localStorage.removeItem(TOKEN_KEY);
      return { ok: true };
    },
    { method: 'post', url: '/auth/logout' },
  );
