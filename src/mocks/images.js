/**
 * Dummy images exported from the Figma file. The API will return real image URLs later;
 * until then mocks call `img('dishes/paneer-tikka')` to get a bundled URL.
 */
const files = import.meta.glob('/src/assets/images/**/*.{webp,png,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function img(path) {
  const base = `/src/assets/images/${path}`;
  return files[`${base}.webp`] || files[`${base}.png`] || files[`${base}.svg`] || files[base] || '';
}
