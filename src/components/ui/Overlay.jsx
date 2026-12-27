import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '@/utils/cx';

import Button from './Button';
import { IconBubble } from './Display';

let locks = 0;

/** Shared open/close behaviour: Esc to close, body scroll lock, focus the panel, return focus after. */
function useOverlay(open, onClose) {
  const panel = useRef(null);
  // Callers often pass a fresh onClose closure on every render (e.g. one that also resets
  // local state). Routing calls through a ref keeps this effect tied only to `open`, so typing
  // inside the sheet never re-triggers it and steals focus back to the panel mid-keystroke.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    locks += 1;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    document.addEventListener('keydown', onKey);
    const t = setTimeout(() => panel.current?.focus({ preventScroll: true }), 30);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      locks -= 1;
      if (!locks) document.body.style.overflow = '';
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);
  return panel;
}

/**
 * Bottom sheet (filter, customise, place order, group tab sheets…).
 *   <Sheet open onClose title="Place order" subtitle="Choose how…" footer={<Button block>…</Button>}>…</Sheet>
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
  bodyClassName,
  closable = true,
  label,
  headerAside,
}) {
  const panel = useOverlay(open, closable ? onClose : undefined);
  const titleId = useId();
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);

  // Drag the handle down to dismiss, like a native bottom sheet.
  const onDragStart = (e) => {
    if (!closable) return;
    drag.current = { startY: e.clientY, startTime: Date.now() };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onDragMove = (e) => {
    if (!drag.current) return;
    setDragY(Math.max(0, e.clientY - drag.current.startY));
  };
  const onDragEnd = (e) => {
    if (!drag.current) return;
    const delta = e.clientY - drag.current.startY;
    const velocity = delta / (Date.now() - drag.current.startTime || 1);
    drag.current = null;
    setDragging(false);
    setDragY(0);
    if (delta > 100 || velocity > 0.5) onClose?.();
  };

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        className="absolute inset-0 animate-fade-in bg-scrim"
        onClick={closable ? onClose : undefined}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : label}
        tabIndex={-1}
        className={cn(
          'absolute inset-x-0 bottom-0 frame flex max-h-[92dvh] animate-sheet-in flex-col rounded-t-28 bg-white shadow-sheet outline-none',
          !dragging && 'transition-transform duration-200',
          className,
        )}
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
      >
        <div
          className="touch-none pt-2.5 pb-1"
          onPointerDown={closable ? onDragStart : undefined}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <span className="mx-auto block h-1 w-10 shrink-0 rounded-full bg-sand-line" aria-hidden />
        </div>
        {title && (
          <div className="flex items-start gap-3 px-6 pt-4 pb-1">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-22 font-semibold text-ink-1">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-14 text-ink-2">{subtitle}</p>}
            </div>
            {headerAside}
          </div>
        )}
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-3 pb-4',
            bodyClassName,
          )}
        >
          {children}
        </div>
        {footer && (
          <div className="flex shrink-0 flex-col gap-3 px-6 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Centered dialog card (GT-13 "You're no longer in a Group Tab"). */
export function Dialog({ open, onClose, children, className, label }) {
  const panel = useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        className="absolute inset-0 animate-fade-in bg-scrim"
        onClick={onClose}
      />
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          'relative w-full max-w-[340px] animate-pop-in rounded-24 bg-white p-6 text-center shadow-pop outline-none',
          className,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Confirm sheet with an icon (Delete cart, Remove member, Close tab…).
 *   tone 'red' | 'cream' | 'mint'
 */
export function ConfirmSheet({
  open,
  onClose,
  icon,
  tone = 'red',
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  loading,
  centered = true,
  confirmVariant = 'primary',
  extra,
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={title}
      footer={
        <>
          <Button block variant={confirmVariant} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
          <Button block variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
        </>
      }
    >
      <div
        className={cn(
          'flex flex-col gap-3 pt-2',
          centered ? 'items-center text-center' : 'items-start',
        )}
      >
        {icon && (
          <IconBubble
            icon={icon}
            tone={tone}
            size={centered ? 64 : 52}
            className={centered ? '' : 'rounded-14'}
          />
        )}
        <h2 className="text-22 font-semibold text-ink-1">{title}</h2>
        {children && <div className="text-15 text-ink-2">{children}</div>}
        {extra}
      </div>
    </Sheet>
  );
}

export function CloseButton({ onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-full text-ink-2 hover:bg-sand',
        className,
      )}
    >
      <X size={20} />
    </button>
  );
}
