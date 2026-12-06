import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { cn } from '@/utils/cx';

/** Back chevron that goes to the previous screen, or `fallback` when opened directly. */
export function BackButton({ to, fallback = '/menu', onClick, className, tone = 'brand' }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => {
        if (onClick) return onClick();
        if (to) return navigate(to);
        if (window.history.state?.idx > 0) navigate(-1);
        else navigate(fallback, { replace: true });
      }}
      className={cn(
        '-ml-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-mint-2',
        tone === 'brand' ? 'text-brand' : 'text-white hover:bg-white/10',
        className,
      )}
    >
      <ChevronLeft size={26} strokeWidth={1.75} />
    </button>
  );
}

/**
 * Screen header: back + title (+ subtitle) + right-side actions.
 *   <PageHeader title="Your Bill" subtitle="Table T-04 · Aug 18" actions={<IconButton …/>} />
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  back = true,
  backTo,
  fallback,
  onBack,
  className,
  titleClassName,
  border,
  children,
}) {
  return (
    <header
      className={cn(
        'sticky top-0 z-30 bg-white/95 backdrop-blur',
        border && 'border-b border-line',
        className,
      )}
    >
      <div className="flex min-h-[60px] items-center gap-2 px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2">
        {back && <BackButton to={backTo} fallback={fallback} onClick={onBack} />}
        <div className="min-w-0 flex-1">
          <h1 className={cn('truncate t-title', titleClassName)}>{title}</h1>
          {subtitle && <p className="truncate text-12 text-ink-2">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/**
 * Scrollable screen body. `nav` leaves room for the bottom nav, `footer` renders a sticky CTA bar.
 */
export function Page({ children, className, nav, footer, footerClassName, bg = 'white' }) {
  return (
    <div
      className={cn(
        'flex min-h-dvh flex-col',
        bg === 'white' ? 'bg-white' : bg === 'sand' ? 'bg-sand' : bg,
      )}
    >
      <div
        className={cn(
          'flex flex-1 flex-col',
          nav && !footer && 'pb-28',
          footer && (nav ? 'pb-48' : 'pb-32'),
          className,
        )}
      >
        {children}
      </div>
      {footer && (
        <div
          className={cn(
            'fixed inset-x-0 z-30 frame border-t border-line bg-white px-4 pt-3',
            nav ? 'bottom-[72px] pb-3' : 'bottom-0 pb-[max(16px,env(safe-area-inset-bottom))]',
            footerClassName,
          )}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
