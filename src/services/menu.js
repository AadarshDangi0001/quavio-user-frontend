import {
  categories,
  drinkIds,
  filterOptions,
  items,
  modifierGroups,
  sections,
  usualIds,
} from '@/mocks/data/menu';
import { venues } from '@/mocks/data/seed';
import { db, itemById } from '@/mocks/db';

import { apiError, call } from './request';

const venueId = () => db.dine?.venueId || 'skygarden';

/** Menu home: venue banner, usuals, drinks and the "Browse menu" grid. */
export const getMenuHome = () =>
  call(
    () => ({
      venue: venues[venueId()],
      usuals: usualIds.map(itemById),
      drinks: drinkIds.map(itemById),
      sections,
    }),
    { url: `/venues/${venueId()}/menu/home` },
  );

export const getCategories = () =>
  call(() => categories, { url: `/venues/${venueId()}/menu/categories` });

/** One food category (e.g. Biryanis) with its popular items and the full list. */
export const getCategory = (id) =>
  call(
    () => {
      const category = categories.find((c) => c.id === id);
      if (!category) throw apiError('Category not found', 404);
      const list = items.filter((i) => i.category === id);
      return {
        category,
        popular: list.filter((i) => i.popular || i.badge).slice(0, 4),
        items: list,
      };
    },
    { url: `/venues/${venueId()}/menu/categories/${id}` },
  );

/**
 * A top-level section (Food, Cocktails…) with tabs for its categories.
 * Food is grouped by category; drink sections are a flat list.
 */
export const getSection = (id = 'food') =>
  call(
    () => {
      const section = sections.find((s) => s.id === id);
      if (!section) throw apiError('Menu section not found', 404);
      if (id === 'food') {
        const order = (c) => (c.id === 'starters' ? -1 : 0);
        const groups = [...categories]
          .sort((a, b) => order(a) - order(b))
          .map((c) => ({
            ...c,
            items: items.filter((i) => i.category === c.id && i.section === 'food'),
          }))
          .filter((g) => g.items.length);
        return { section, sections, groups };
      }
      const list = items.filter((i) => i.section === id);
      return { section, sections, groups: [{ id, name: section.name, about: '', items: list }] };
    },
    { url: `/venues/${venueId()}/menu/sections/${id}` },
  );

export const getItem = (id) =>
  call(
    () => {
      const item = itemById(id);
      if (!item) throw apiError('This dish is no longer on the menu', 404);
      return {
        ...item,
        groups: item.modifiers.map((m) => modifierGroups[m]).filter(Boolean),
        pairings: items.filter((i) => i.category === item.category && i.id !== id).slice(0, 4),
      };
    },
    { url: `/venues/${venueId()}/menu/items/${id}` },
  );

export const getFilterOptions = () => call(() => filterOptions, { url: '/menu/filters' });

/** Apply filter-sheet choices to a list of items. */
export function applyFilters(list, f = {}) {
  if (!f) return list;
  return list.filter((i) => {
    if (f.veg === 'veg' && i.veg !== 'veg') return false;
    if (f.veg === 'nonveg' && i.veg === 'veg') return false;
    if (f.diet?.includes('Vegetarian') && i.veg !== 'veg') return false;
    if (f.diet?.includes('Gluten-Free') && i.allergens.includes('Gluten')) return false;
    if (f.diet?.includes('Dairy-Free') && i.allergens.includes('Dairy')) return false;
    if (f.allergens?.some((a) => i.allergens.includes(a))) return false;
    if (f.attributes?.includes('Under ₹500') && i.price >= 500) return false;
    if (f.attributes?.includes('Chef’s Pick') && !i.attributes.includes('Chef’s Pick'))
      return false;
    if (f.attributes?.includes('Signature') && !i.attributes.includes('Signature')) return false;
    if (f.attributes?.includes('Available Now') && !i.available) return false;
    return true;
  });
}

export const countFilters = (f = {}) =>
  (f.diet?.length || 0) +
  (f.allergens?.length || 0) +
  (f.attributes?.length || 0) +
  (f.veg ? 1 : 0);

export const searchMenu = (q, filters) =>
  call(
    () => {
      const term = q.trim().toLowerCase();
      const hits = term
        ? items.filter((i) => `${i.name} ${i.short} ${i.category}`.toLowerCase().includes(term))
        : [];
      return applyFilters(hits, filters);
    },
    { url: `/venues/${venueId()}/menu/search`, params: { q } },
  );

export const POPULAR_SEARCHES = ['Paneer', 'Biryani', 'Cold Coffee', 'Dessert', 'Momos'];
