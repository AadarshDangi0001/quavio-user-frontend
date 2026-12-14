import { http } from '@/api/client';

import { toVenue } from './mappers';
import { clearMenuCache } from './menu';
import { visitOrders } from './orders';
import { apiError } from './request';
import { readDine, registerVenue, tableLabel, writeDine } from './session';

const OBJECT_ID = /^[a-f\d]{24}$/i;

/** A table QR opens "<guest app>/t/<tableId>"; accept that URL, a bare id, or "quavio://…/<id>". */
export function tableIdFromQr(payload) {
  const text = String(payload || '').trim();
  if (OBJECT_ID.test(text)) return text;
  const match = text.match(/\/t\/([a-f\d]{24})(?:[/?#]|$)/i) || text.match(/([a-f\d]{24})\s*$/i);
  return match ? match[1] : null;
}

let venueCache = null; // { restaurantId, at, promise }

export async function getTableAvailability(restaurantId) {
  const { tables } = await http.get('/public/tables', { restaurantId });
  return tables;
}

async function fetchVenue(restaurantId) {
  const [restaurant, list] = await Promise.all([
    http.get(`/public/restaurants/${restaurantId}`),
    getTableAvailability(restaurantId).catch(() => []),
  ]);
  const venue = toVenue(restaurant, list);
  registerVenue(venue);
  return venue;
}

/** The restaurant you're seated at (or `id`), with its tables. Cached for a minute. */
export function getVenue(id) {
  const restaurantId = id || readDine()?.restaurantId;
  if (!restaurantId) return Promise.reject(apiError('Scan the QR on your table first'));
  const fresh = venueCache?.restaurantId === restaurantId && Date.now() - venueCache.at < 60000;
  if (!fresh) {
    const promise = fetchVenue(restaurantId).catch((err) => {
      if (venueCache?.promise === promise) venueCache = null;
      throw err;
    });
    venueCache = { restaurantId, at: Date.now(), promise };
  }
  return venueCache.promise;
}

/**
 * Opening a table QR starts a dine-in session at that table. No login needed: the guest can
 * browse the menu straight away and signs in when they order.
 */
export async function scanTable(payload) {
  const tableId = tableIdFromQr(payload);
  if (!tableId) throw apiError('This QR isn’t a Quavio table code');
  const table = await http.get(`/public/tables/${tableId}`);
  const restaurantId = String(table.restaurantId);
  const prev = readDine();
  const sameVisit = prev?.restaurantId === restaurantId;
  const session = writeDine({
    id: sameVisit ? prev.id : `dine_${Date.now()}`,
    restaurantId,
    tableId: String(table.tableId),
    tableNumber: table.tableNumber,
    table: tableLabel(table.tableNumber),
    section: table.section,
    startedAt: sameVisit ? prev.startedAt : new Date().toISOString(),
  });
  if (!sameVisit) clearMenuCache();
  venueCache = null;
  const venue = await getVenue(restaurantId);
  return { session, venue };
}

/** { session, venue } for the table you're at, or null. */
export async function getDineSession() {
  const session = readDine();
  if (!session) return null;
  try {
    return { session, venue: await getVenue(session.restaurantId) };
  } catch (err) {
    // The table's restaurant is gone or inactive: forget the session.
    if (err.status === 404 || err.status === 403) {
      writeDine(null);
      return null;
    }
    throw err;
  }
}

/** Moved tables? Point new orders at another table of the same restaurant. */
export async function changeTable(label) {
  const session = readDine();
  if (!session) throw apiError('Scan your table QR first');
  const active = (await visitOrders()).some(
    (o) => String(o.tableId) === session.tableId && !['completed', 'cancelled'].includes(o.status),
  );
  if (active)
    throw apiError('You have an order in progress at this table. Ask the staff to move it.');
  const tables = await getTableAvailability(session.restaurantId);
  const table = tables.find((t) => String(t.tableNumber) === label);
  if (table?.status !== 'available') throw apiError(`Table ${label} is no longer available`);
  return writeDine({
    ...session,
    tableId: String(table.tableId),
    tableNumber: table.tableNumber,
    table: label,
    section: table.section,
  });
}

export async function endDineSession() {
  writeDine(null);
  clearMenuCache();
  venueCache = null;
  return { ok: true };
}

/** Service request types. `id` is what the UI uses, `type` is the backend's value. */
export const SERVICE_TYPES = [
  {
    id: 'waiter',
    type: 'call_waiter',
    title: 'Call Waiter',
    hint: 'A staff member will come to your table',
  },
  {
    id: 'water',
    type: 'water_refill',
    title: 'Water Refill',
    hint: 'We’ll bring water to your table',
  },
  {
    id: 'cutlery',
    type: 'extra_cutlery',
    title: 'Extra Cutlery',
    hint: 'Spoons, forks, or chopsticks',
  },
  { id: 'napkins', type: 'napkins', title: 'Napkins', hint: 'We’ll bring napkins right away' },
  { id: 'clean', type: 'clean_table', title: 'Clean Table', hint: 'Request a quick table cleanup' },
  { id: 'other', type: 'other', title: 'Other Request', hint: 'Type a custom request' },
];

/** The service shortcuts this restaurant shows (all of them if it hasn't chosen). */
export async function getServiceTypes() {
  const session = readDine();
  if (!session) return SERVICE_TYPES;
  const { displayedServiceRequests: shown } = await http.get('/public/service-requests/displayed', {
    restaurantId: session.restaurantId,
  });
  if (!Array.isArray(shown) || !shown.length) return SERVICE_TYPES;
  return SERVICE_TYPES.filter((s) => s.id === 'other' || shown.includes(s.type));
}

/** Call waiter, water, … for your table. Needs sign-in. */
export async function requestService({ type, note }) {
  const session = readDine();
  if (!session) throw apiError('Scan your table QR first');
  const kind = SERVICE_TYPES.find((s) => s.id === type || s.type === type);
  if (!kind) throw apiError('Choose what you need');
  if (kind.id === 'other' && !note?.trim()) throw apiError('Tell us what you need');
  await http.post('/public/service-requests', {
    tableId: session.tableId,
    type: kind.type,
    ...(note?.trim() ? { message: note.trim().slice(0, 300) } : {}),
  });
  return {
    id: `req_${Date.now()}`,
    type: kind.id,
    note: note?.trim() || '',
    table: session.table,
    at: new Date().toISOString(),
    status: 'sent',
  };
}
