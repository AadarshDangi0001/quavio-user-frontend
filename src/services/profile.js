import { db, itemById, save } from '@/mocks/db';

import { apiError, call, nextId } from './request';

export const getProfile = () => call(() => db.user, { url: '/me' });

export const updateProfile = (patch) =>
  call(
    () => {
      if (patch.firstName !== undefined && !patch.firstName.trim())
        throw apiError('First name is required');
      Object.assign(db.user, patch);
      db.user.name = [db.user.firstName, db.user.lastName].filter(Boolean).join(' ');
      save();
      return db.user;
    },
    { method: 'patch', url: '/me', data: patch },
  );

export const updatePreferences = (patch) =>
  call(
    () => {
      Object.assign(db.user.preferences, patch);
      save();
      return db.user.preferences;
    },
    { method: 'patch', url: '/me/preferences', data: patch },
  );

export const updateNotificationSettings = (patch) =>
  call(
    () => {
      db.user.notifications = { ...db.user.notifications, ...patch };
      save();
      return db.user.notifications;
    },
    { method: 'patch', url: '/me/notification-settings', data: patch },
  );

export const updatePrivacy = (patch) =>
  call(
    () => {
      db.user.privacy = { ...db.user.privacy, ...patch };
      save();
      return db.user.privacy;
    },
    { method: 'patch', url: '/me/privacy', data: patch },
  );

export const exportData = () =>
  call(() => ({ requested: true, email: db.user.email }), { method: 'post', url: '/me/export' });

export const deleteAccount = (otp) =>
  call(
    () => {
      if (!/^\d{6}$/.test(otp)) throw apiError('Enter the 6-digit code to confirm');
      db.auth.token = null;
      db.auth.onboarded = false;
      save();
      return { deleted: true };
    },
    { method: 'delete', url: '/me', data: { otp } },
  );

/* Addresses */
export const getAddresses = () => call(() => db.addresses, { url: '/me/addresses' });

export const saveAddress = (address) =>
  call(
    () => {
      if (!address.label?.trim() || !address.line?.trim())
        throw apiError('Add a label and the full address');
      if (address.isDefault) db.addresses.forEach((a) => (a.isDefault = false));
      const existing = db.addresses.find((a) => a.id === address.id);
      if (existing) Object.assign(existing, address);
      else db.addresses.push({ ...address, id: nextId('addr') });
      if (!db.addresses.some((a) => a.isDefault) && db.addresses[0])
        db.addresses[0].isDefault = true;
      save();
      return db.addresses;
    },
    address.id
      ? { method: 'put', url: `/me/addresses/${address.id}`, data: address }
      : { method: 'post', url: '/me/addresses', data: address },
  );

export const deleteAddress = (id) =>
  call(
    () => {
      db.addresses = db.addresses.filter((a) => a.id !== id);
      if (!db.addresses.some((a) => a.isDefault) && db.addresses[0])
        db.addresses[0].isDefault = true;
      save();
      return db.addresses;
    },
    { method: 'delete', url: `/me/addresses/${id}` },
  );

/* Payment methods */
export const getPaymentMethods = () =>
  call(() => db.paymentMethods, { url: '/me/payment-methods' });

export const addPaymentMethod = (method) =>
  call(
    () => {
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
    },
    { method: 'post', url: '/me/payment-methods', data: method },
  );

export const setDefaultPaymentMethod = (id) =>
  call(
    () => {
      db.paymentMethods.forEach((m) => (m.isDefault = m.id === id));
      save();
      return db.paymentMethods;
    },
    { method: 'post', url: `/me/payment-methods/${id}/default` },
  );

export const removePaymentMethod = (id) =>
  call(
    () => {
      db.paymentMethods = db.paymentMethods.filter((m) => m.id !== id);
      if (!db.paymentMethods.some((m) => m.isDefault) && db.paymentMethods[0])
        db.paymentMethods[0].isDefault = true;
      save();
      return db.paymentMethods;
    },
    { method: 'delete', url: `/me/payment-methods/${id}` },
  );

/* History, usuals, favourites */
export const getOrderHistory = () => call(() => db.history, { url: '/me/visits' });

export const getReceipt = (id) =>
  call(
    () => {
      const r = db.history.find((h) => h.id === id) || db.history[0];
      if (!r) throw apiError('Receipt not found', 404);
      return r;
    },
    { url: `/me/visits/${id}/receipt` },
  );

export const getUsuals = () =>
  call(
    () =>
      db.usuals.map((u) => ({
        ...u,
        items: u.items.map((i) => ({ ...i, image: itemById(i.itemId)?.image || null })),
      })),
    { url: '/me/usuals' },
  );

export const clearUsual = (id) =>
  call(
    () => {
      db.usuals = db.usuals.filter((u) => u.id !== id);
      save();
      return db.usuals;
    },
    { method: 'delete', url: `/me/usuals/${id}` },
  );

export const updateUsual = (id, itemsList) =>
  call(
    () => {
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
    },
    { method: 'put', url: `/me/usuals/${id}`, data: { items: itemsList } },
  );

export const getFavourites = () => call(() => db.favourites, { url: '/me/favourites' });

export const removeFavourite = (kind, id) =>
  call(
    () => {
      if (kind === 'venue') db.favourites.venues = db.favourites.venues.filter((v) => v.id !== id);
      else db.favourites.dishes = db.favourites.dishes.filter((d) => d.itemId !== id);
      save();
      return db.favourites;
    },
    { method: 'delete', url: `/me/favourites/${kind}/${id}` },
  );

/* Notifications (bell) */
export const getNotifications = () => call(() => db.notifications, { url: '/me/notifications' });

export const markAllNotificationsRead = () =>
  call(
    () => {
      db.notifications.forEach((n) => (n.read = true));
      save();
      return db.notifications;
    },
    { method: 'post', url: '/me/notifications/read-all' },
  );

export const markNotificationRead = (id) =>
  call(
    () => {
      const n = db.notifications.find((x) => x.id === id);
      if (n) n.read = true;
      save();
      return db.notifications;
    },
    { method: 'post', url: `/me/notifications/${id}/read` },
  );
