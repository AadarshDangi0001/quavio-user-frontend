import {
  ChevronRight,
  Clock,
  Crown,
  Info,
  Plus,
  Share2,
  ShoppingCart,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { MemberRow, TabSummary } from '@/components/group/GroupTabParts';
import { Page, PageHeader } from '@/components/layout/Page';
import RequireTable from '@/components/layout/RequireTable';
import { AddDot } from '@/components/menu/MenuCards';
import { CustomiseSheet } from '@/components/menu/MenuSheets';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  IconButton,
  Img,
  KeyValue,
  Note,
  Stepper,
  VegMark,
} from '@/components/ui';
import { useApp } from '@/context/appContext';
import { useCartActions } from '@/hooks/useCartActions';
import { addToCart, clearCart, placeOrder, removeCoupon } from '@/services/cart';
import { getItem } from '@/services/menu';
import { cn } from '@/utils/cx';
import { money, pluralize } from '@/utils/format';
import { notify } from '@/utils/notify';

import { CouponSheet, DeleteCartSheet, PlaceOrderSheet, ShareBillSheet } from './CartSheets';

const m2 = (v) => money(v, { decimals: true });

function CartLine({ line, onQty, onEdit }) {
  const [open, setOpen] = useState(false);
  const opts = line.options.map((o) => o.label).join(' · ');
  return (
    <div className="relative flex items-start gap-3 rounded-14 border border-line p-3">
      <button
        type="button"
        aria-label={`Customise ${line.name}`}
        className="absolute inset-0 z-10 rounded-14"
        onClick={onEdit}
      />
      <Img src={line.image} className="size-[52px] shrink-0 rounded-10" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-15 font-medium text-ink-1">
          <VegMark type={line.veg} size={13} />
          <span className="truncate">{line.name}</span>
        </p>
        {opts || line.note ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="relative z-20 mt-0.5 flex items-center gap-1 text-12 text-ink-3"
          >
            {open ? 'Hide' : 'Customised'}{' '}
            <ChevronRight size={12} className={cn('transition-transform', open && 'rotate-90')} />
          </button>
        ) : (
          <p className="mt-0.5 text-12 text-ink-3">Regular</p>
        )}
        {open && (
          <p className="mt-1 text-12 text-ink-2">
            {opts}
            {line.note && <span className="block italic">“{line.note}”</span>}
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="text-15 font-semibold">{m2(line.unitPrice * line.qty)}</span>
        <div className="relative z-20">
          <Stepper
            size="sm"
            value={line.qty}
            onChange={(q) => onQty(line.id, q)}
            label={`${line.name} quantity`}
          />
        </div>
      </div>
    </div>
  );
}

function Cart() {
  const navigate = useNavigate();
  const { cart, setCart, venue, table, tab, refreshTab } = useApp();
  const { setQty, add } = useCartActions();
  const [sheet, setSheet] = useState(null);
  const [editing, setEditing] = useState(null);
  const editLine = async (line) => {
    try {
      const item = await getItem(line.itemId);
      setEditing({ item, line });
    } catch (err) {
      notify(err.message, { tone: 'error' });
    }
  };
  const groupOpen = tab && tab.status === 'open';

  if (!cart?.count) {
    return (
      <Page nav>
        <PageHeader title="Your Cart" subtitle={`${venue.name} · Table ${table}`} />
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          className="flex-1 justify-center"
          action={<Button to="/menu">Browse menu</Button>}
        >
          Add dishes from the menu and they’ll show up here.
        </EmptyState>
      </Page>
    );
  }

  const others = groupOpen ? tab.members.filter((m) => !m.you && m.lines.length) : [];
  const yourBill = cart.total;
  const groupBill = groupOpen ? Math.round(tab.spent + cart.subtotal) : 0;

  const onPlace = async (choice) => {
    try {
      const payMode = choice === 'group' || choice === 'group-online' ? 'group' : choice;
      const order = await placeOrder({ payMode });
      setCart({ ...cart, lines: [], count: 0, subtotal: 0, total: 0 });
      await refreshTab();
      setSheet(null);
      if (order.couponError)
        notify(`Order placed, but the coupon wasn’t applied: ${order.couponError}`, {
          tone: 'error',
        });
      if (choice === 'group-online') navigate('/payment?type=group');
      else navigate(`/order-placed/${order.id}`, { replace: true });
    } catch (err) {
      if (err.code === 'auth_required') {
        setSheet(null);
        notify('Sign in to place your order — your cart is saved');
        return navigate(`/login?next=${encodeURIComponent('/cart')}`);
      }
      notify(err.message, { tone: 'error' });
      if (err.code === 'limit_exceeded') setSheet(null);
    }
  };

  return (
    <Page
      nav
      footer={
        groupOpen ? (
          <div className="flex items-center gap-4">
            <span className="flex flex-col">
              <span className="text-20 font-semibold">{money(yourBill)}</span>
              <span className="text-11 text-ink-2">
                Your order · {pluralize(cart.count, 'item')}
              </span>
            </span>
            <Button className="flex-1" onClick={() => setSheet('place')}>
              Place order
            </Button>
          </div>
        ) : (
          <Button block onClick={() => setSheet('place')}>
            Place Order · {m2(cart.total)}
          </Button>
        )
      }
    >
      <PageHeader
        title="Your Cart"
        subtitle={`${venue.name} · Table ${table}`}
        actions={
          <>
            {/* Share bill button hidden for now.
            <IconButton
              icon={Share2}
              label="Share bill"
              tone="outline"
              size={38}
              onClick={() => setSheet('share')}
            />
            */}
            <IconButton
              icon={Trash2}
              label="Delete cart"
              tone="danger"
              size={38}
              onClick={() => setSheet('delete')}
            />
          </>
        }
      />
      <div className="flex flex-col gap-4 px-4">
        {groupOpen ? (
          <TabSummary tab={tab} after={cart.subtotal} manage={tab.isHost} />
        ) : (
          <div className="rounded-16 bg-mint-2 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-18 font-semibold text-brand">{venue.name}</h2>
              <span className="text-12 text-ink-2">Table {table.replace('T-0', '')}</span>
            </div>
            <p className="mt-3 flex items-center gap-2 text-13 text-ink-1">
              <Clock size={16} className="text-ink-2" aria-hidden /> Goes straight to the kitchen
              when you place it
            </p>
            {venue.orderingPaused && (
              <p className="mt-2 text-13 font-semibold text-danger">
                {venue.name} isn’t taking new orders right now
                {venue.ordering?.reason ? ` · ${venue.ordering.reason}` : ''}
              </p>
            )}
          </div>
        )}

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-16 font-medium text-ink-1">
              {groupOpen ? 'Your Items' : 'Selected Items'}
            </h2>
            <Badge tone="mint">{pluralize(cart.count, 'item')}</Badge>
          </div>
          <div className="mt-3 flex flex-col gap-2.5">
            {cart.lines.map((l) => (
              <CartLine key={l.id} line={l} onQty={setQty} onEdit={() => editLine(l)} />
            ))}
          </div>
          <Link
            to="/menu"
            className="mt-2 flex h-11 items-center justify-center gap-1.5 rounded-12 border border-dashed border-brand/60 text-14 font-medium text-brand hover:bg-mint-2"
          >
            <Plus size={16} /> Add more items
          </Link>
        </section>

        {!groupOpen && cart.suggestions.length > 0 && (
          <Card className="p-4">
            <h2 className="text-16 font-medium text-ink-1">You might also like</h2>
            <p className="text-12 text-ink-2">Hey there, 20+ people ordered these today</p>
            <div className="-mx-4 mt-3 no-scrollbar flex gap-3 overflow-x-auto px-4">
              {cart.suggestions.map((s) => (
                <div
                  key={s.id}
                  className="relative flex w-[124px] shrink-0 flex-col overflow-hidden rounded-12 border border-line"
                >
                  <Link
                    to={`/menu/item/${s.id}`}
                    aria-label={`View ${s.name}`}
                    className="absolute inset-0 z-10 rounded-12 focus-visible:outline-offset-[-2px]"
                  />
                  <Img src={s.image} className="h-[72px] shrink-0" />
                  <div className="flex flex-1 flex-col p-2">
                    <p className="truncate text-12 font-medium">{s.name}</p>
                    <p className="line-clamp-2 text-10 text-ink-3">{s.serves || s.short}</p>
                    <div className="mt-auto flex items-center justify-between pt-1">
                      <span className="text-13 font-semibold">{money(s.price)}</span>
                      <div className="relative z-20">
                        <AddDot onClick={() => add(s)} label={`Add ${s.name}`} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-2.5">
          <Discount
            icon={TagIcon}
            label={cart.coupon ? `${cart.coupon.code} applied` : 'Apply Coupon'}
            sub={cart.coupon ? 'Checked by the restaurant when you place the order' : null}
            active={Boolean(cart.coupon)}
            onClick={() => setSheet('coupon')}
            onRemove={async () => setCart(await removeCoupon())}
          />
        </div>

        {groupOpen && others.length > 0 && (
          <Card className="border-brand/60 p-4">
            <h2 className="text-16 font-medium text-ink-1">
              {tab.isHost ? 'All group tab orders' : 'Group tab orders'}
            </h2>
            <p className="text-11 text-ink-2">
              {tab.isHost ? 'As host you see every order' : 'Already placed by others'}
            </p>
            <div className="mt-2 divide-y divide-line">
              {others.map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  sub="Order placed"
                  className="py-3"
                  right={
                    <span className="flex flex-col items-end gap-1">
                      <span className="text-14 font-semibold">{money(m.spent)}</span>
                      <Badge tone="green">Placed</Badge>
                    </span>
                  }
                />
              ))}
            </div>
          </Card>
        )}

        {groupOpen ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-14 bg-brand-deep p-3.5 text-white">
                <p className="text-10 font-semibold tracking-wider text-cream uppercase">
                  Your bill
                </p>
                <p className="mt-1 text-24 font-semibold">{money(yourBill)}</p>
                <p className="text-11 text-white/70">Item total</p>
              </div>
              <div className="rounded-14 border border-line p-3.5">
                <p className="text-10 font-semibold tracking-wider text-ink-3 uppercase">
                  Group bill
                </p>
                <p className="mt-1 text-24 font-semibold">{money(groupBill)}</p>
                <p className="text-11 text-ink-2">All {tab.members.length} members</p>
              </div>
            </div>
            <Note icon={tab.isHost ? Crown : Info} tone={tab.isHost ? 'mint' : 'sand'}>
              {tab.isHost
                ? 'As host you can pay for the whole tab now or when you close it.'
                : 'You can only pay for your own order. The host settles the group bill.'}
            </Note>
          </>
        ) : (
          <Card className="p-4">
            <h2 className="text-16 font-medium text-ink-1">Bill Details</h2>
            <div className="mt-3 flex flex-col gap-2 text-13">
              <KeyValue label="Item Total" value={m2(cart.subtotal)} className="text-13" />
              {cart.coupon && (
                <KeyValue
                  label={`Coupon (${cart.coupon.code})`}
                  value="Applied when you order"
                  tone="green"
                  className="text-13"
                />
              )}
              {cart.gst > 0 && (
                <KeyValue
                  label={`GST (${cart.gstRate}%)`}
                  value={m2(cart.gst)}
                  className="text-13"
                />
              )}
              <Divider className="my-1" />
              <KeyValue
                label={cart.coupon ? 'To Pay (before coupon)' : 'To Pay'}
                value={m2(cart.total)}
                strong
                className="text-15"
              />
            </div>
          </Card>
        )}
      </div>

      {editing && (
        <CustomiseSheet
          open
          item={editing.item}
          line={editing.line}
          onClose={() => setEditing(null)}
          onAdd={async (changes) => {
            setCart(
              await addToCart({
                ...changes,
                itemId: editing.line.itemId,
                replaceLineId: editing.line.id,
              }),
            );
          }}
        />
      )}
      <DeleteCartSheet
        open={sheet === 'delete'}
        onClose={() => setSheet(null)}
        count={cart.count}
        onConfirm={async () => {
          setCart(await clearCart());
          notify('Cart cleared');
        }}
      />
      <CouponSheet open={sheet === 'coupon'} onClose={() => setSheet(null)} onApplied={setCart} />
      <ShareBillSheet
        open={sheet === 'share'}
        onClose={() => setSheet(null)}
        venue={venue}
        table={table}
        count={cart.count}
        amount={cart.total}
      />
      {sheet === 'place' && (
        <PlaceOrderSheet
          open
          onClose={() => setSheet(null)}
          tab={tab}
          count={cart.count}
          amount={groupOpen && !tab.isHost ? yourBill : groupOpen ? cart.subtotal : cart.total}
          onPlace={onPlace}
        />
      )}
    </Page>
  );
}

function Discount({ icon: Icon, label, sub, active, onClick, onRemove }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-12 border px-4 py-3',
        active ? 'border-brand/50 bg-mint-2' : 'border-line',
      )}
    >
      <Icon size={18} className="text-brand" aria-hidden />
      <button type="button" onClick={onClick} className="min-w-0 flex-1 text-left">
        <span className="block text-14 font-medium text-ink-1">{label}</span>
        {sub && <span className="block text-12 text-ink-2">{sub}</span>}
      </button>
      {active ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="text-ink-3 hover:text-danger"
        >
          <X size={18} />
        </button>
      ) : (
        <ChevronRight size={18} className="text-ink-3" aria-hidden />
      )}
    </div>
  );
}

export default function CartPage() {
  return (
    <RequireTable title="Your Cart">
      <Cart />
    </RequireTable>
  );
}
