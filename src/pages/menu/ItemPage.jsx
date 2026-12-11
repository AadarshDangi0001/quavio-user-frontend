import { Heart, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { BackButton } from '@/components/layout/Page';
import { DishTile, Rail } from '@/components/menu/MenuCards';
import { CustomiseSheet } from '@/components/menu/MenuSheets';
import {
  Button,
  ErrorState,
  IconButton,
  Img,
  RoundStepper,
  Skeleton,
  Tag,
  VegMark,
} from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { useCartActions } from '@/hooks/useCartActions';
import { getItem } from '@/services/menu';
import { money } from '@/utils/format';
import { notify } from '@/utils/notify';

const ATTR_TONES = { Veg: 'green', 'Chef’s Pick': 'gold', Signature: 'mint' };

/** 08 · Item detail — hero photo, tags, description, allergens, quantity, add to cart. */
export default function ItemPage() {
  const { id } = useParams();
  const { data: item, error, reload } = useApi(() => getItem(id), [id]);
  const navigate = useNavigate();
  const { add, qtyOf } = useCartActions();
  const [qty, setQty] = useState(1);
  const [customise, setCustomise] = useState(false);
  const [fav, setFav] = useState(false);
  const [busy, setBusy] = useState(false);

  if (error)
    return <ErrorState error={error} onRetry={reload} className="min-h-dvh justify-center" />;
  if (!item)
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-[390px] rounded-none" />
        <Skeleton className="mx-6 h-10" />
        <Skeleton className="mx-6 h-24" />
      </div>
    );

  const attrs = [
    item.veg === 'veg' ? 'Veg' : null,
    ...item.attributes.filter((a) => a !== 'Spicy'),
  ].filter(Boolean);
  const inCart = qtyOf(item.id);

  /** Back to the screen the dish was opened from (the menu when opened directly). */
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/menu', { replace: true });
  };

  const addNow = async () => {
    if (item.groups.length) return setCustomise(true);
    setBusy(true);
    const added = await add(item, { qty });
    setBusy(false);
    if (added) goBack();
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white pb-32">
      <div className="relative">
        <Img src={item.image} eager className="h-[390px]" alt={item.name} />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/40 to-transparent px-4 pt-[max(12px,env(safe-area-inset-top))] pb-6">
          <BackButton tone="white" />
          <div className="flex gap-2">
            <IconButton
              icon={Share2}
              tone="glass"
              label="Share dish"
              size={38}
              onClick={async () => {
                const url = window.location.href;
                if (navigator.share)
                  await navigator.share({ title: item.name, url }).catch(() => {});
                else {
                  navigator.clipboard?.writeText(url);
                  notify('Link copied');
                }
              }}
            />
            <IconButton
              icon={Heart}
              tone="glass"
              label={fav ? 'Remove from favourites' : 'Save to favourites'}
              size={38}
              className={fav ? 'text-danger [&_svg]:fill-danger' : ''}
              onClick={() => {
                setFav(!fav);
                notify(fav ? 'Removed from favourites' : 'Saved to favourites');
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 px-6 pt-6">
        <VegMark type={item.veg} size={18} />
        <div className="-mt-3 flex items-start justify-between gap-4">
          <h1 className="text-32 leading-[38px] font-semibold text-brand">{item.name}</h1>
          <span className="pt-1 text-24 font-semibold text-brand">{money(item.price)}</span>
        </div>
        {attrs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {attrs.map((a) => (
              <Tag key={a} tone={ATTR_TONES[a] || 'grey'} className="h-6 px-2.5 text-12">
                {a}
              </Tag>
            ))}
          </div>
        )}
        <p className="border-b border-line pb-5 text-15 leading-[22px] text-ink-2">
          {item.description}
        </p>
        <section className="flex flex-col gap-2.5">
          <h2 className="text-20 font-semibold text-brand">Allergen Info</h2>
          {item.allergens.length ? (
            <div className="flex flex-wrap gap-2">
              {item.allergens.map((a) => (
                <Tag key={a} tone="grey" className="h-6 px-2 text-12">
                  {a}
                </Tag>
              ))}
            </div>
          ) : (
            <p className="text-14 text-ink-2">
              No common allergens listed. Ask your server if you have a specific allergy.
            </p>
          )}
        </section>
        <div className="flex items-center justify-between">
          <h2 className="text-17 text-16 font-semibold text-brand">Select Quantity</h2>
          {item.groups.length ? (
            <Button variant="outline" size="sm" onClick={() => setCustomise(true)}>
              Customise
            </Button>
          ) : (
            <RoundStepper value={qty} onChange={setQty} />
          )}
        </div>
        {inCart > 0 && <p className="-mt-3 text-13 text-brand">{inCart} already in your cart</p>}
        {item.pairings.length > 0 && (
          <section className="flex flex-col gap-3 pt-2">
            <h2 className="text-16 font-semibold text-ink-1">Goes well with</h2>
            <Rail>
              {item.pairings.map((p) => (
                <DishTile key={p.id} item={p} onAdd={(x) => add(x)} className="w-[130px]" />
              ))}
            </Rail>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 frame bg-white px-6 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        <Button block size="lg" onClick={addNow} loading={busy} disabled={!item.available}>
          {item.available
            ? `Add to Cart - ${money(item.price * (item.groups.length ? 1 : qty))}`
            : 'Currently unavailable'}
        </Button>
      </div>
      {customise && (
        <CustomiseSheet
          item={item}
          open
          onClose={() => setCustomise(false)}
          onAdd={async (o) => {
            if (await add(item, o)) goBack();
          }}
        />
      )}
    </div>
  );
}
