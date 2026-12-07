import { http } from '@/api/client';
import { db, itemById, save } from '@/mocks/db';

import { DIET_TO_API, getSession } from './auth';
import { toReceipt } from './mappers';
import { apiError, call, nextId } from './request';

/*
 * Profile: name, email, photo and diet are saved on the backend (/public/auth/me).
 * Visit history and receipts come from your paid bills (/public/bills/my).
 * Notification settings, privacy, addresses, saved payment methods, usuals, favourites and
 * the alerts bell have no API yet and still use dummy data from src/mocks.
 */

export const getProfile = async () => (await getSession()).user;

/** Upload a photo picked in the browser (a blob: URL) as the avatar. */
async function uploadAvatar(blobUrl) {
  const blob = await fetch(blobUrl).then((r) => r.blob());
  const form = new FormData();
  form.append(
    'avatar',
    blob,
    `avatar.${(blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`,
  );
  await http.post('/public/auth/me/avatar', form);
}

export async function updateProfile(patch) {
  if (patch.firstName !== undefined && !patch.firstName.trim())
    throw apiError('First name is required');
  const body = {};
  if (patch.firstName !== undefined || patch.lastName !== undefined) {
    body.fullName = [patch.firstName, patch.lastName]
      .map((x) => (x || '').trim())
      .filter(Boolean)
      .join(' ');
  }
  if (patch.email !== undefined && patch.email.trim()) body.email = patch.email.trim();
  if (patch.dateOfBirth !== undefined) body.dateOfBirth = patch.dateOfBirth || null;
  if (Object.keys(body).length) await http.patch('/public/auth/me', body);

  if (typeof patch.photo === 'string' && patch.photo.startsWith('blob:')) {
    await uploadAvatar(patch.photo);
  } else if (patch.photo === null && patch.hadPhoto) {
    await http.delete('/public/auth/me/avatar');
  }
  return getProfile();
}

/** Diet is saved on the backend; allergies, spice, language and theme stay local for now. */
export async function updatePreferences(patch) {
  if (patch.diet !== undefined) {
    await http.patch('/public/auth/me', { diet: DIET_TO_API[patch.diet] ?? null });
  }
  Object.assign(db.user.preferences, patch);
  save();
  return db.user.preferences;
}

export const updateNotificationSettings = (patch) =>
  call(() => {
    db.user.notifications = { ...db.user.notifications, ...patch };
    save();
    return db.user.notifications;
  });

export const updatePrivacy = (patch) =>
  call(() => {
    db.user.privacy = { ...db.user.privacy, ...patch };
    save();
    return db.user.privacy;
  });

export const exportData = () => call(() => ({ requested: true, email: db.user.email }));

export const deleteAccount = (otp) =>
  call(() => {
    if (!/^\d{6}$/.test(otp)) throw apiError('Enter the 6-digit code to confirm');
    throw apiError('Deleting your account isn’t available yet. Contact support to remove it.');
  });

/* Addresses */
export const getAddresses = () => call(() => db.addresses);

export const saveAddress = (address) =>
  call(() => {
    if (!address.label?.trim() || !address.line?.trim())
      throw apiError('Add a label and the full address');
    if (address.isDefault) db.addresses.forEach((a) => (a.isDefault = false));
    const existing = db.addresses.find((a) => a.id === address.id);
    if (existing) Object.assign(existing, address);
    else db.addresses.push({ ...address, id: nextId('addr') });
    if (!db.addresses.some((a) => a.isDefault) && db.addresses[0]) db.addresses[0].isDefault = true;
    save();
    return db.addresses;
  });

export const deleteAddress = (id) =>
  call(() => {
    db.addresses = db.addresses.filter((a) => a.id !== id);
    if (!db.addresses.some((a) => a.isDefault) && db.addresses[0]) db.addresses[0].isDefault = true;
    save();
    return db.addresses;
  });

/* Payment methods */
export const getPaymentMethods = () => call(() => db.paymentMethods);

export const addPaymentMethod = (method) =>
  call(() => {
    let entry;
    if (method.type === 'upi') {
      if (!/^[\w.-]+@[\w]+$/.test(method.handle || ''))
        throw apiError('Enter a valid UPI ID, like name@okaxis');
      entry = {
        id: nextId('pm'),
        type: 'upi',
        handle: method.handle,
        label: `UPI ID (${method.handle})`,
      };
    } else {
      const digits = String(method.number || '').replace(/\D/g, '');
      if (digits.length < 15) throw apiError('Enter a valid card number');
      if (!/^\d{2}\/\d{2}$/.test(method.expiry || ''))
        throw apiError('Expiry should look like 09/28');
      const brand = digits.startsWith('4')
        ? 'Visa'
        : digits.startsWith('5')
          ? 'Mastercard'
          : 'RuPay';
      entry = {
        id: nextId('pm'),
        type: 'card',
        brand,
        last4: digits.slice(-4),
        expiry: method.expiry,
        label: `${brand} ending in ${digits.slice(-4)}`,
      };
    }
    entry.isDefault = method.isDefault || !db.paymentMethods.length;
    if (entry.isDefault) db.paymentMethods.forEach((m) => (m.isDefault = false));
    db.paymentMethods.push(entry);
    save();
    return db.paymentMethods;
  });

export const setDefaultPaymentMethod = (id) =>
  call(() => {
    db.paymentMethods.forEach((m) => (m.isDefault = m.id === id));
    save();
    return db.paymentMethods;
  });

export const removePaymentMethod = (id) =>
  call(() => {
    db.paymentMethods = db.paymentMethods.filter((m) => m.id !== id);
    if (!db.paymentMethods.some((m) => m.isDefault) && db.paymentMethods[0])
      db.paymentMethods[0].isDefault = true;
    save();
    return db.paymentMethods;
  });

/* History (paid bills), usuals, favourites */
async function paidBills() {
  const { bills = [] } = await http.get('/public/bills/my', { status: 'paid', limit: '100' });
  return bills;
}

export async function getOrderHistory() {
  return (await paidBills()).map(toReceipt);
}

/** A receipt by bill number or bill id. */
export async function getReceipt(id) {
  try {
    const { bill } = await http.get(`/public/bills/${encodeURIComponent(id)}`);
    return toReceipt(bill);
  } catch (err) {
    if (err.status !== 404 && err.status !== 400) throw err;
    const match = (await paidBills()).find((b) => b.billNumber === id || String(b._id) === id);
    if (!match) throw apiError('Receipt not found', 404);
    return toReceipt(match);
  }
}

export const getUsuals = () =>
  call(() =>
    db.usuals.map((u) => ({
      ...u,
      items: u.items.map((i) => ({ ...i, image: itemById(i.itemId)?.image || null })),
    })),
  );

export const clearUsual = (id) =>
  call(() => {
    db.usuals = db.usuals.filter((u) => u.id !== id);
    save();
    return db.usuals;
  });

export const updateUsual = (id, itemsList) =>
  call(() => {
    const u = db.usuals.find((x) => x.id === id);
    if (u) {
      u.items = itemsList
        .filter((i) => i.qty > 0)
        .map(({ itemId, name, qty }) => ({ itemId, name, qty }));
      u.updated = 'Just now';
    }
    save();
    return db.usuals.map((x) => ({
      ...x,
      items: x.items.map((i) => ({ ...i, image: itemById(i.itemId)?.image || null })),
    }));
  });

export const getFavourites = () => call(() => db.favourites);

export const removeFavourite = (kind, id) =>
  call(() => {
    if (kind === 'venue') db.favourites.venues = db.favourites.venues.filter((v) => v.id !== id);
    else db.favourites.dishes = db.favourites.dishes.filter((d) => d.itemId !== id);
    save();
    return db.favourites;
  });

/* Notifications (bell) */
export const getNotifications = () => call(() => db.notifications);

export const markAllNotificationsRead = () =>
  call(() => {
    db.notifications.forEach((n) => (n.read = true));
    save();
    return db.notifications;
  });

export const markNotificationRead = (id) =>
  call(() => {
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.read = true;
    save();
    return db.notifications;
  });
