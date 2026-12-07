import { venues } from '@/mocks/data/seed';
import { db, save } from '@/mocks/db';

/**
 * The table the guest is sitting at, kept in localStorage so a refresh keeps it.
 * Set by opening a table QR (/t/<tableId>); everything restaurant-scoped reads it.
 *
 *   { id, restaurantId, tableId, tableNumber, table, section, startedAt, lastActiveAt }
 *
 * `table` is the label the UI shows ("4"). The dummy-data features (Group Tab, …) still read
 * db.dine from src/mocks, so it is mirrored there with the real restaurant and table.
 */
const KEY = 'quavio.guest.dine.v1';

/**
 * A table session ends after 6 hours with no activity (scanning, ordering, checking the
 * bill or orders), so opening the app the next day doesn't drop you at yesterday's table.
 */
export const SESSION_IDLE_MS = 6 * 60 * 60 * 1000;

const isStale = (dine) =>
  Date.now() - new Date(dine.lastActiveAt || dine.startedAt).getTime() > SESSION_IDLE_MS;

export function readDine() {
  try {
    const dine = JSON.parse(localStorage.getItem(KEY)) || null;
    if (dine && isStale(dine)) {
      localStorage.removeItem(KEY);
      mirror(null);
      return null;
    }
    return dine;
  } catch {
    return null;
  }
}

export function writeDine(dine) {
  if (dine)
    localStorage.setItem(KEY, JSON.stringify({ ...dine, lastActiveAt: new Date().toISOString() }));
  else localStorage.removeItem(KEY);
  mirror(dine);
  return dine;
}

/** Mark the session as in use (keeps a long dinner from expiring). */
export function touchDine() {
  const dine = readDine();
  if (dine)
    localStorage.setItem(KEY, JSON.stringify({ ...dine, lastActiveAt: new Date().toISOString() }));
}

/** Keep the dummy-data DB pointed at the same restaurant and table. */
function mirror(dine) {
  if (!dine) {
    db.dine = null;
  } else if (!db.dine || db.dine.id !== dine.id) {
    db.dine = {
      id: dine.id,
      venueId: dine.restaurantId,
      table: dine.table,
      startedAt: dine.startedAt,
    };
    db.bill = { addedTables: [], method: db.bill?.method || 'counter', settledAt: null };
  } else {
    db.dine.table = dine.table;
  }
  save();
}

/** Register the real restaurant with the dummy-data features so they show its name. */
export function registerVenue(venue) {
  if (venue?.id) venues[venue.id] = venue;
}

export const tableLabel = (tableNumber) => String(tableNumber);

// Bring the mirror in line on load (e.g. after the mock DB was reset).
mirror(readDine());
