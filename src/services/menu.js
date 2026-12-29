import { http } from '@/api/client';
import { filterOptions } from '@/mocks/data/menu';

import { toItem } from './mappers';
import { apiError } from './request';
import { readDine } from './session';

/**
 * Menu of the restaurant you're seated at, from the public menu API:
 *   backend Category    → "section"   (Breakfast, Mains… — the Browse menu grid)
 *   backend Subcategory → "category"  (tabs inside a section)
 *   backend Food        → item
 * The whole menu comes in ONE request (GET /public/menu/full, cached on the server)
 * and is kept here for a few minutes.
 */
const TTL = 3 * 60 * 1000;
let cache = null; // { restaurantId, at, promise }

const restaurantId = () => {
  const id = readDine()?.restaurantId;
  if (!id) throw apiError('Scan the QR on your table to see the menu');
  return id;
};

async function fetchMenu(rid) {
  const {
    categories: backendCategories = [],
    subcategories = [],
    foods = [],
  } = await http.get('/public/menu/full', { restaurantId: rid });

  const subToSection = Object.fromEntries(
    (subcategories || []).map((s) => [String(s._id), String(s.categoryId?._id ?? s.categoryId)]),
  );
  const items = foods.map((f) => toItem(f, subToSection));

  const countBy = (key) =>
    items.reduce((acc, i) => ((acc[i[key]] = (acc[i[key]] || 0) + 1), acc), {});
  const perSection = countBy('section');
  const perCategory = countBy('category');

  const sections = backendCategories
    .map((c) => ({
      id: String(c._id),
      name: c.name,
      image: c.image || null,
      count: perSection[String(c._id)] || 0,
      about: c.description || '',
    }))
    .filter((s) => s.count > 0);
  const sectionById = Object.fromEntries(sections.map((s) => [s.id, s]));

  const categories = (subcategories || [])
    .map((s) => {
      const sectionId = subToSection[String(s._id)];
      return {
        id: String(s._id),
        section: sectionId,
        name: s.name,
        image: s.image || sectionById[sectionId]?.image || null,
        banner: s.image || sectionById[sectionId]?.image || null,
        about: s.description || '',
        facts: sectionById[sectionId] ? [sectionById[sectionId].name] : [],
        count: perCategory[String(s._id)] || 0,
      };
    })
    .filter((c) => c.count > 0);

  return { sections, categories, items };
}

/** The current restaurant's menu (cached). */
export function loadMenu({ fresh = false } = {}) {
  const rid = restaurantId();
  const stale = !cache || cache.restaurantId !== rid || Date.now() - cache.at > TTL;
  if (fresh || stale) {
    const promise = fetchMenu(rid).catch((err) => {
      if (cache?.promise === promise) cache = null;
      throw err;
    });
    cache = { restaurantId: rid, at: Date.now(), promise };
  }
  return cache.promise;
}

export const clearMenuCache = () => {
  cache = null;
};

/** Look up dishes by id (used to put photos and veg marks on order lines). */
export async function itemsById() {
  try {
    const { items } = await loadMenu();
    return Object.fromEntries(items.map((i) => [i.id, i]));
  } catch {
    return {};
  }
}

const popularOf = (items) => {
  const picked = items.filter((i) => i.available && i.popular);
  return picked.length ? picked : items.filter((i) => i.available && i.badge);
};

const DRINKS = /drink|beverage|coffee|tea|shake|juice|bar|cocktail|mocktail|smoothie|cooler/i;

export async function getPopularItems() {
  const { items } = await loadMenu();
  return popularOf(items);
}

/** Menu home: popular dishes, a drinks rail (when the menu has drinks) and the Browse menu grid. */
export async function getMenuHome() {
  const { sections, items } = await loadMenu();
  const drinkSection = sections.find((s) => DRINKS.test(s.name));
  return {
    popular: popularOf(items).slice(0, 8),
    drinks: drinkSection
      ? items.filter((i) => i.section === drinkSection.id && i.available).slice(0, 8)
      : [],
    drinkSection: drinkSection || null,
    sections,
  };
}

/** "All Categories": every subcategory that has dishes. */
export async function getCategories() {
  const { categories } = await loadMenu();
  return categories;
}

/** One subcategory with its popular dishes and the full list. */
export async function getCategory(id) {
  const { categories, items } = await loadMenu();
  const category = categories.find((c) => c.id === id);
  if (!category) throw apiError('Category not found', 404);
  const list = items.filter((i) => i.category === id);
  return {
    category,
    popular: list.filter((i) => i.popular || i.badge).slice(0, 4),
    items: list,
  };
}

/** A section (backend category) with a tab per subcategory. */
export async function getSection(id) {
  const { sections, categories, items } = await loadMenu();
  const section = sections.find((s) => s.id === id) || sections[0];
  if (!section) throw apiError('This menu has no dishes yet', 404);
  const groups = categories
    .filter((c) => c.section === section.id)
    .map((c) => ({ ...c, items: items.filter((i) => i.category === c.id) }))
    .filter((g) => g.items.length);
  return { section, sections, groups };
}

/**
 * Every section, each with its own tab-per-subcategory groups — for the Browse menu's one
 * continuous scroll, where both the section picker and the category tabs follow what's on
 * screen instead of being scoped to a single section.
 */
export async function getAllSections() {
  const { sections, categories, items } = await loadMenu();
  return sections
    .map((section) => ({
      section,
      groups: categories
        .filter((c) => c.section === section.id)
        .map((c) => ({ ...c, items: items.filter((i) => i.category === c.id) }))
        .filter((g) => g.items.length),
    }))
    .filter((s) => s.groups.length);
}

export async function getItem(id) {
  const { items } = await loadMenu();
  const item = items.find((i) => i.id === id);
  if (!item) throw apiError('This dish is no longer on the menu', 404);
  return {
    ...item,
    pairings: items
      .filter((i) => i.category === item.category && i.id !== id && i.available)
      .slice(0, 4),
  };
}

export const getFilterOptions = async () => filterOptions;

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

export async function searchMenu(q, filters) {
  const { items, categories } = await loadMenu();
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const hits = items.filter((i) =>
    `${i.name} ${i.short} ${catName[i.category] || ''} ${i.attributes.join(' ')}`
      .toLowerCase()
      .includes(term),
  );
  return applyFilters(hits, filters);
}

/** Search suggestions: the restaurant's popular dishes. */
export async function getPopularSearches() {
  const { items } = await loadMenu();
  return popularOf(items)
    .map((i) => i.name)
    .slice(0, 5);
}
