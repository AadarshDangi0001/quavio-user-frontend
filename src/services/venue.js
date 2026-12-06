import { venues } from '@/mocks/data/seed';
import { db, save } from '@/mocks/db';

import { apiError, call, nextId } from './request';

/**
 * Scanning a table QR starts a dine-in session.
 * QR payloads look like "quavio://skygarden/T-04"; in mock mode any code (or none) opens Skygarden.
 */
export const scanTable = (payload = 'quavio://skygarden/T-04') =>
  call(
    () => {
      const [, venueId = 'skygarden', table = 'T-04'] =
        String(payload).match(/quavio:\/\/([\w-]+)\/([\w-]+)/) || [];
      const venue = venues[venueId];
      if (!venue) throw apiError('This QR isn’t a Quavio table code');
      if (!db.dine || db.dine.venueId !== venueId) {
        db.dine = { id: nextId('dine'), venueId, table, startedAt: new Date().toISOString() };
        db.bill = { addedTables: [], method: 'counter', settledAt: null };
      } else db.dine.table = table;
      save();
      return { session: db.dine, venue };
    },
    { method: 'post', url: '/dine/sessions', data: { payload } },
  );

export const getDineSession = () =>
  call(() => (db.dine ? { session: db.dine, venue: venues[db.dine.venueId] } : null), {
    url: '/dine/sessions/current',
  });

export const changeTable = (table) =>
  call(
    () => {
      if (!db.dine) throw apiError('Scan your table QR first');
      const venue = venues[db.dine.venueId];
      if (!venue.tables.includes(table)) throw apiError(`${table} isn’t a table at ${venue.name}`);
      db.dine.table = table;
      if (db.groupTab && db.groupTab.status === 'open') db.groupTab.table = table;
      save();
      return db.dine;
    },
    { method: 'patch', url: '/dine/sessions/current', data: { table } },
  );

export const endDineSession = () =>
  call(
    () => {
      db.dine = null;
      db.cart = { lines: [], coupon: null, cardId: null };
      save();
      return { ok: true };
    },
    { method: 'delete', url: '/dine/sessions/current' },
  );

export const getVenue = (id) =>
  call(
    () => {
      const v = venues[id || db.dine?.venueId || 'skygarden'];
      if (!v) throw apiError('Venue not found', 404);
      return v;
    },
    { url: `/venues/${id}` },
  );

export const SERVICE_TYPES = [
  { id: 'waiter', title: 'Call Waiter', hint: 'A staff member will come to your table' },
  { id: 'water', title: 'Water Refill', hint: 'We’ll bring water to your table' },
  { id: 'cutlery', title: 'Extra Cutlery', hint: 'Spoons, forks, or chopsticks' },
  { id: 'napkins', title: 'Napkins', hint: 'We’ll bring napkins right away' },
  { id: 'clean', title: 'Clean Table', hint: 'Request a quick table cleanup' },
  { id: 'other', title: 'Other Request', hint: 'Type a custom request' },
];

export const requestService = ({ type, note }) =>
  call(
    () => {
      if (!db.dine) throw apiError('Scan your table QR first');
      if (type === 'other' && !note?.trim()) throw apiError('Tell us what you need');
      const req = {
        id: nextId('req'),
        type,
        note: note?.trim() || '',
        table: db.dine.table,
        at: new Date().toISOString(),
        status: 'sent',
      };
      db.serviceRequests.unshift(req);
      save();
      return req;
    },
    { method: 'post', url: '/dine/service-requests', data: { type, note } },
  );
