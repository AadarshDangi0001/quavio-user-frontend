import { venues } from '@/mocks/data/seed';
import { db, save } from '@/mocks/db';

/**
 * The table the guest is sitting at, kept in localStorage so a refresh keeps it.
 * Set by opening a table QR (/t/<tableId>); everything restaurant-scoped reads it.
 *
 *   { id, restaurantId, tableId, tableNumber, table, section, startedAt }
 *
 * `table` is the label the UI shows ("4"). The dummy-data features (Group Tab, …) still read
 * db.dine from src/mocks, so it is mirrored there with the real restaurant and table.
 */
const KEY = 'quavio.guest.dine.v1';

export function readDine() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

export function writeDine(dine) {
  if (dine) localStorage.setItem(KEY, JSON.stringify(dine));
  else localStorage.removeItem(KEY);
  mirror(dine);
  return dine;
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
