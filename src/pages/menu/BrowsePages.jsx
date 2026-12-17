import { ChevronDown, ChevronRight, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { BackButton, Page, PageHeader } from '@/components/layout/Page';
import RequireTable from '@/components/layout/RequireTable';
import {
  CartBar,
  CategoryAbout,
  CategoryTile,
  DishTile,
  GroupHeader,
  ItemCard,
  Rail,
} from '@/components/menu/MenuCards';
import { CustomiseSheet, FilterSheet } from '@/components/menu/MenuSheets';
import {
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  Img,
  Note,
  SearchField,
  Sheet,
  Skeleton,
  UnderlineTabs,
  VegMark,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useApi } from '@/hooks/useApi';
import { useCartActions } from '@/hooks/useCartActions';
import {
  applyFilters,
  countFilters,
  getCategories,
  getCategory,
  getItem,
  getPopularItems,
  getPopularSearches,
  getSection,
  searchMenu,
} from '@/services/menu';
import { cn } from '@/utils/cx';

/** Add from a list: open the Customise sheet when the dish has options, otherwise add straight away. */
function useQuickAdd() {
  const { add, setQty, plainLine, qtyOf } = useCartActions();
  const [customise, setCustomise] = useState(null);
  const quickAdd = async (item) => {
    const full = await getItem(item.id);
    if (full.groups.length) setCustomise(full);
    else add(item);
  };
  const sheet = customise && (
    <CustomiseSheet
      key={customise.id}
      item={customise}
      open
      onClose={() => setCustomise(null)}
      onAdd={(o) => add(customise, o)}
    />
  );
  return { quickAdd, sheet, setQty, plainLine, qtyOf };
}

const ListSkeleton = () => (
  <div className="flex flex-col gap-3 px-4 pt-4">
    {[0, 1, 2].map((i) => (
      <Skeleton key={i} className="h-[148px] rounded-16" />
    ))}
  </div>
);

export function PopularPage() {
  const { data: items, error, reload } = useApi(getPopularItems, []);
  const { quickAdd, sheet } = useQuickAdd();
  const { cart } = useApp();

  return (
    <RequireTable>
      <Page nav>
        <PageHeader title="Popular Here" fallback="/menu" />
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !items ? (
          <ListSkeleton />
        ) : items.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No popular dishes available right now"
            action={<Link to="/menu">Browse menu</Link>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 px-4 pt-2 pb-28">
            {items.map((item) => (
              <DishTile key={item.id} item={item} onAdd={quickAdd} className="w-full" />
            ))}
          </div>
        )}
        <CartBar cart={cart} />
        {sheet}
      </Page>
    </RequireTable>
  );
}

/** 04 · All Categories. */
export function AllCategoriesPage() {
  const navigate = useNavigate();
  const { data, error, reload } = useApi(() => getCategories(), []);
  return (
    <RequireTable>
      <Page nav>
        <PageHeader
          title="All Categories"
          subtitle="Explore the full menu"
          actions={
            <IconButton
              icon={Search}
              className="text-ink-3 [&>svg]:size-4"
              label="Search the menu"
              onClick={() => navigate('/menu/search')}
            />
          }
        />
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : (
          <div className="grid grid-cols-2 gap-3 px-4 pt-2">
            {(data || Array.from({ length: 6 }, (_, i) => ({ id: i }))).map((c) =>
              c.name ? (
                <CategoryTile
                  key={c.id}
                  to={`/menu/categories/${c.id}`}
                  name={c.name}
                  count={c.count}
                  image={c.image}
                  className="aspect-[155/145]"
                />
              ) : (
                <Skeleton key={c.id} className="aspect-[155/145] rounded-12" />
              ),
            )}
          </div>
        )}
      </Page>
    </RequireTable>
  );
}

/** 05 · Category detail (e.g. Biryanis): banner, about, popular rail, all items. */
export function CategoryPage() {
  const { id } = useParams();
  const { cart } = useApp();
  const navigate = useNavigate();
  const { data, error, reload } = useApi(() => getCategory(id), [id]);
  const { quickAdd, sheet, setQty, plainLine, qtyOf } = useQuickAdd();
  return (
    <RequireTable>
      <Page nav>
        <PageHeader
          title="All Categories"
          fallback="/menu/categories"
          actions={
            <IconButton
              icon={Search}
              className="text-ink-3 [&>svg]:size-4"
              label="Search the menu"
              onClick={() => navigate('/menu/search')}
            />
          }
        />
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <ListSkeleton />
        ) : (
          <div className="flex flex-col gap-5 px-4">
            <div className="relative h-[140px] overflow-hidden rounded-12">
              <Img src={data.category.banner} eager className="absolute inset-0" />
              <span
                className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70"
                aria-hidden
              />
              <span className="absolute bottom-3 left-3 text-white">
                <span className="block text-20 font-medium">{data.category.name}</span>
                <span className="text-12 text-white/70">{data.category.count} items</span>
              </span>
            </div>
            <CategoryAbout category={data.category} />
            {data.popular.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-16 text-ink-2">Popular In {data.category.name}</h2>
                <Rail>
                  {data.popular.map((i) => (
                    <DishTile key={i.id} item={i} onAdd={quickAdd} className="w-[124px]" />
                  ))}
                </Rail>
              </section>
            )}
            <section className="flex flex-col gap-3">
              <h2 className="text-16 text-ink-2">All Items</h2>
              {data.items.map((i) => (
                <ItemCard
                  key={i.id}
                  item={i}
                  onAdd={quickAdd}
                  line={plainLine(i.id)}
                  onQty={setQty}
                  qty={qtyOf(i.id)}
                />
              ))}
            </section>
            <Note>
              Items may contain nuts, dairy, or gluten. Tap any item for full allergen details.
            </Note>
          </div>
        )}
        <CartBar cart={cart} />
        {sheet}
      </Page>
    </RequireTable>
  );
}

/** 03 · "Skygarden Menu" — section picker, category tabs, veg filter, grouped list. */
export function SectionPage() {
  const { id = 'food' } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { venue, cart } = useApp();
  const { data, error, reload } = useApi(() => getSection(id), [id]);
  const [tab, setTab] = useState('all');
  const [filters, setFilters] = useState(state?.filters || {});
  const [sheet, setSheet] = useState(null);
  const { quickAdd, sheet: customise, setQty, plainLine, qtyOf } = useQuickAdd();

  const groups = useMemo(() => {
    if (!data) return [];
    return data.groups
      .filter((g) => tab === 'all' || g.id === tab)
      .map((g) => ({ ...g, items: applyFilters(g.items, filters) }))
      .filter((g) => g.items.length);
  }, [data, tab, filters]);

  const n = countFilters({ ...filters, veg: undefined });
  const setVeg = (v) => setFilters((f) => ({ ...f, veg: f.veg === v ? undefined : v }));

  return (
    <RequireTable>
      <Page nav>
        <PageHeader
          title={`${venue?.name || ''} Menu`}
          actions={
            <IconButton
              icon={Search}
              className="text-ink-3 [&>svg]:size-4"
              label="Search the menu"
              onClick={() => navigate('/menu/search')}
            />
          }
        />
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <ListSkeleton />
        ) : (
          <div className="flex flex-col gap-4 px-4">
            <button
              type="button"
              onClick={() => setSheet('sections')}
              className="flex h-12 items-center gap-3 rounded-12 border border-line px-2 text-left shadow-soft"
            >
              <Img src={data.section.image} className="size-9 rounded-8" />
              <span className="flex-1">
                <span className="block text-15 font-medium">{data.section.name}</span>
                <span className="text-11 text-ink-3">{data.section.count} items</span>
              </span>
              <span className="flex size-6 items-center justify-center rounded-full border border-line text-ink-3">
                <ChevronDown size={14} />
              </span>
            </button>
            {data.groups.length > 1 && (
              <UnderlineTabs
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'all', label: 'All' },
                  ...data.groups.map((g) => ({ value: g.id, label: g.name })),
                ]}
              />
            )}
            <div className="flex items-center gap-2">
              <Chip
                variant="soft"
                size="sm"
                selected={filters.veg === 'veg'}
                onClick={() => setVeg('veg')}
                className="gap-2 rounded-8 bg-white"
              >
                <VegMark type="veg" /> Veg
              </Chip>
              <Chip
                variant="soft"
                size="sm"
                selected={filters.veg === 'nonveg'}
                onClick={() => setVeg('nonveg')}
                className="gap-2 rounded-8 bg-white"
              >
                <VegMark type="nonveg" /> Non - Veg
              </Chip>
              <span className="flex-1" />
              <button
                type="button"
                onClick={() => setSheet('filter')}
                aria-label="More filters"
                className="relative flex size-9 items-center justify-center text-brand"
              >
                <SlidersHorizontal size={20} />
                {n > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                    {n}
                  </span>
                )}
              </button>
            </div>
            {n > 0 && (
              <div className="-mt-1 flex flex-wrap gap-1.5">
                {[
                  ...(filters.diet || []),
                  ...(filters.allergens || []).map((a) => `No ${a}`),
                  ...(filters.attributes || []),
                ].map((t) => (
                  <span
                    key={t}
                    className="inline-flex h-6 items-center rounded-full bg-mint px-2.5 text-12 text-brand"
                  >
                    {t}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => setFilters({ veg: filters.veg })}
                  className="inline-flex h-6 items-center gap-1 px-1 text-12 text-ink-2 underline"
                >
                  <X size={12} /> Clear
                </button>
              </div>
            )}
            {groups.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="Nothing matches your filters"
                action={<Chip onClick={() => setFilters({})}>Clear filters</Chip>}
              >
                Try removing a filter to see more dishes.
              </EmptyState>
            ) : (
              groups.map((g) => (
                <section key={g.id} className="flex flex-col gap-3">
                  <GroupHeader group={g} />
                  {g.items.map((i) => (
                    <ItemCard
                      key={i.id}
                      item={i}
                      onAdd={quickAdd}
                      line={plainLine(i.id)}
                      onQty={setQty}
                      qty={qtyOf(i.id)}
                    />
                  ))}
                </section>
              ))
            )}
          </div>
        )}
        <CartBar cart={cart} />
        {customise}
        <FilterSheet
          key={JSON.stringify(filters)}
          open={sheet === 'filter'}
          onClose={() => setSheet(null)}
          value={filters}
          onApply={(f) => setFilters({ ...f, veg: filters.veg })}
        />
        <Sheet
          open={sheet === 'sections'}
          onClose={() => setSheet(null)}
          title="Menu"
          subtitle="Jump to another part of the menu"
        >
          <div className="flex flex-col divide-y divide-line">
            {data?.sections.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={s.unavailable}
                onClick={() => {
                  setSheet(null);
                  setTab('all');
                  navigate(`/menu/section/${s.id}`, { replace: true });
                }}
                className={cn(
                  'flex items-center gap-3 py-3 text-left disabled:opacity-50',
                  s.id === id && 'text-brand',
                )}
              >
                <Img src={s.image} className="size-11 rounded-10" />
                <span className="flex-1">
                  <span className="block text-15 font-medium">{s.name}</span>
                  <span className="text-12 text-ink-3">
                    {s.unavailable ? 'Unavailable right now' : `${s.count} items`}
                  </span>
                </span>
                <ChevronRight size={16} className="text-ink-3" />
              </button>
            ))}
          </div>
        </Sheet>
      </Page>
    </RequireTable>
  );
}

/** 06 · Search results. Live search with recent/popular suggestions and an empty state. */
export function SearchPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);
  const { data: results } = useApi(() => searchMenu(q, filters), [q, filters]);
  const { data: popular } = useApi(() => getPopularSearches(), []);
  const { quickAdd, sheet, setQty, plainLine, qtyOf } = useQuickAdd();
  const { cart } = useApp();
  return (
    <RequireTable>
      <Page nav>
        <header className="sticky top-0 z-30 flex items-center gap-2 bg-white px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
          <BackButton />
          <SearchField value={q} onChange={setQ} onClear={() => setQ('')} autoFocus />
          <button
            type="button"
            aria-label="Filter results"
            onClick={() => setFilterOpen(true)}
            className="flex size-10 items-center justify-center text-brand"
          >
            <SlidersHorizontal size={22} />
          </button>
        </header>
        <div className="flex flex-col gap-3 px-4">
          {!q.trim() ? (
            popular?.length > 0 && (
              <section className="flex flex-col gap-3 pt-2">
                <h2 className="t-overline text-ink-3">Popular searches</h2>
                <div className="flex flex-wrap gap-2">
                  {popular.map((s) => (
                    <Chip key={s} onClick={() => setQ(s)}>
                      {s}
                    </Chip>
                  ))}
                </div>
              </section>
            )
          ) : results && results.length === 0 ? (
            <EmptyState icon={SearchX} title={`No results for “${q}”`}>
              Try a dish name or a category from the menu.
            </EmptyState>
          ) : (
            <>
              <div className="-mx-4 flex flex-col divide-y divide-line border-b border-line shadow-[0_8px_24px_rgb(15_26_23/0.06)]">
                {(results || []).slice(0, 4).map((i) => (
                  <Link
                    key={i.id}
                    to={`/menu/item/${i.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-sand/60"
                  >
                    <Img src={i.image} className="size-10 rounded-8" />
                    <span className="flex-1 text-16 text-ink-1">{i.name}</span>
                    <ChevronRight size={16} className="text-ink-3" />
                  </Link>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                {(results || []).map((i) => (
                  <ResultCard
                    key={i.id}
                    item={i}
                    onAdd={quickAdd}
                    line={plainLine(i.id)}
                    onQty={setQty}
                    qty={qtyOf(i.id)}
                    onOpen={() => navigate(`/menu/item/${i.id}`)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
        <CartBar cart={cart} />
        {sheet}
        <FilterSheet
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          value={filters}
          onApply={setFilters}
        />
      </Page>
    </RequireTable>
  );
}

function ResultCard({ item, onAdd, onOpen, qty }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-16 border border-line bg-white">
      <button type="button" onClick={onOpen} className="text-left">
        <Img src={item.image} className="h-[120px]" />
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <span
          className="flex items-center gap-1.5 text-10 font-semibold tracking-wide uppercase"
          style={{ color: item.veg === 'veg' ? 'var(--color-veg)' : 'var(--color-danger)' }}
        >
          <VegMark type={item.veg} size={12} /> {item.veg === 'veg' ? 'Veg' : 'Non-veg'}
        </span>
        <span className="line-clamp-2 text-15 text-ink-1">{item.name}</span>
        <span className="mt-auto flex items-center justify-between pt-2">
          <span className="text-15 font-semibold text-brand">₹{item.price.toFixed(2)}</span>
          <button
            type="button"
            onClick={() => onAdd(item)}
            className="h-7 rounded-6 border border-brand px-3 text-12 font-semibold text-brand"
          >
            {qty ? `ADD · ${qty}` : 'ADD'}
          </button>
        </span>
      </div>
    </div>
  );
}
