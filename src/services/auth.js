import { http } from '@/api/client';
import { db, save } from '@/mocks/db';

import { apiError } from './request';

/**
 * Phone + OTP sign-in against /public/auth. The backend keeps the session in HttpOnly
 * cookies, so the app never sees a token: "signed in" means GET /auth/me succeeds.
 *
 * Login and registration are one screen: sendOtp tries login, and if there is no account
 * for that number it throws `needs_name`; the page asks for a name and calls sendOtp again
 * with `fullName`, which registers instead.
 */
const FLAGS = 'quavio.guest.auth.v1';
const readFlags = () => {
  try {
    return JSON.parse(localStorage.getItem(FLAGS)) || {};
  } catch {
    return {};
  }
};
const writeFlags = (patch) => {
  const next = { ...readFlags(), ...patch };
  localStorage.setItem(FLAGS, JSON.stringify(next));
  return next;
};

/** Backend diet ↔ the app's diet ids. */
export const DIET_TO_API = { veg: 'veg', nonveg: 'non_veg', egg: 'egg', jain: 'jain' };
const DIET_FROM_API = { veg: 'veg', non_veg: 'nonveg', egg: 'egg', jain: 'jain' };

const digits = (phone) =>
  String(phone || '')
    .replace(/\D/g, '')
    .slice(-10);

/**
 * Backend user → the user object the pages read. Settings that have no API yet
 * (notification streams, privacy, language, theme, allergies…) still come from the dummy DB.
 */
export function toUser(me, stats) {
  const [firstName = '', ...rest] = String(me.fullName || '')
    .trim()
    .split(/\s+/);
  const extras = db.user || {};
  return {
    ...extras,
    id: String(me._id || me.id),
    firstName,
    lastName: rest.join(' '),
    name: me.fullName || '',
    phone: digits(me.phone),
    email: me.email || '',
    photo: me.avatar || null,
    dateOfBirth: me.dateOfBirth ? String(me.dateOfBirth).slice(0, 10) : null,
    role: me.role,
    memberSince: me.createdAt || extras.memberSince,
    stats: stats || { orders: 0, venues: 0, spent: 0 },
    preferences: {
      ...(extras.preferences || {}),
      diet: DIET_FROM_API[me.diet] || extras.preferences?.diet || null,
    },
  };
}

/** Lifetime numbers for the profile header, from the guest's paid bills. */
async function getStats() {
  try {
    const { bills = [] } = await http.get('/public/bills/my', { status: 'paid', limit: '100' });
    return {
      orders: bills.length,
      venues: new Set(bills.map((b) => String(b.restaurantId))).size,
      spent: Math.round(bills.reduce((a, b) => a + (b.totalInPaise || 0), 0) / 100),
    };
  } catch {
    return { orders: 0, venues: 0, spent: 0 };
  }
}

/** Current sign-in state. Guests can browse the menu but must sign in to order. */
export async function getSession() {
  const flags = readFlags();
  try {
    const { user: me } = await http.get('/public/auth/me');
    const stats = await getStats();
    return {
      signedIn: true,
      guest: false,
      onboarded: flags.onboarded !== false,
      user: toUser(me, stats),
    };
  } catch (err) {
    if (err.status && err.status !== 401 && err.status !== 403 && err.status !== 404) throw err;
    return { signedIn: false, guest: Boolean(flags.guest), onboarded: false, user: null };
  }
}

/**
 * Send a login OTP, or a registration OTP when `fullName` is given.
 * Throws an error with code `needs_name` when the number has no account yet.
 */
export async function sendOtp(phone, { fullName, email } = {}) {
  const number = digits(phone);
  if (number.length !== 10) throw apiError('Enter a valid 10-digit mobile number');
  if (fullName != null) {
    if (fullName.trim().length < 2) throw apiError('Please enter your full name');
    await http.post('/public/auth/register', {
      phone: number,
      fullName: fullName.trim(),
      ...(email?.trim() ? { email: email.trim() } : {}),
    });
    return { sentTo: number, purpose: 'registration', resendIn: 30 };
  }
  try {
    await http.post('/public/auth/login', { phone: number });
    return { sentTo: number, purpose: 'login', resendIn: 30 };
  } catch (err) {
    if (err.status === 404) throw apiError('No account for this number yet', 404, 'needs_name');
    throw err;
  }
}

export async function verifyOtp(phone, code, purpose = 'login') {
  if (!/^\d{6}$/.test(code)) throw apiError('Enter the 6-digit code');
  const res = await http.post('/public/auth/verify-otp', {
    phone: digits(phone),
    otp: code,
    purpose,
  });
  const isNew = Boolean(res?.isNewUser);
  writeFlags({ guest: false, onboarded: !isNew });
  return { user: res?.user, isNew };
}

/** Google sign-in with an ID token from Google Identity Services. */
export async function socialSignIn(provider, idToken) {
  if (provider !== 'google') throw apiError('Only Google sign-in is available');
  if (!idToken) throw apiError('Google sign-in was cancelled');
  const res = await http.post('/public/auth/google', { idToken });
  const isNew = Boolean(res?.isNewUser);
  writeFlags({ guest: false, onboarded: !isNew });
  return { user: res?.user, isNew };
}

/** Browse without an account (ordering will ask to sign in). */
export async function continueAsGuest() {
  writeFlags({ guest: true });
  return { guest: true };
}

/** Saves what the new guest picked during onboarding and marks it done. */
export async function completeOnboarding(patch = {}) {
  const body = {};
  if (patch.profile?.firstName)
    body.fullName = [patch.profile.firstName, patch.profile.lastName].filter(Boolean).join(' ');
  if (patch.preferences?.diet && DIET_TO_API[patch.preferences.diet])
    body.diet = DIET_TO_API[patch.preferences.diet];
  if (Object.keys(body).length) await http.patch('/public/auth/me', body);
  // Allergies and other tastes have no API yet; keep them in the dummy DB.
  Object.assign(db.user.preferences, patch.preferences || {});
  save();
  writeFlags({ onboarded: true });
  return { ok: true };
}

export async function logout() {
  try {
    await http.post('/public/auth/logout');
  } finally {
    writeFlags({ guest: false, onboarded: false });
  }
  return { ok: true };
}
