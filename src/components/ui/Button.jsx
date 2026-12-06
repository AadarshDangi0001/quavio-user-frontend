import { Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { cn } from '@/utils/cx';

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-2 active:bg-brand-deep disabled:bg-brand/35',
  outline:
    'border-[1.5px] border-brand bg-white text-brand hover:bg-mint-2 disabled:border-brand/30 disabled:text-brand/40',
  soft: 'bg-mint text-brand hover:bg-mint-3',
  ghost: 'text-brand hover:bg-mint-2',
  danger: 'border-[1.5px] border-danger bg-white text-danger hover:bg-danger-wash',
  dangerSolid: 'bg-danger text-white hover:bg-danger-ink',
  white: 'bg-white text-brand hover:bg-mint-2',
  dark: 'bg-ink text-white hover:bg-ink-1',
  link: 'h-auto px-0 text-brand underline-offset-4 hover:underline',
};

const SIZES = {
  lg: 'h-[52px] gap-2 rounded-12 px-6 text-16',
  md: 'h-12 gap-2 rounded-12 px-5 text-15',
  sm: 'h-10 gap-1.5 rounded-10 px-4 text-14',
  xs: 'h-8 gap-1 rounded-8 px-3 text-13',
};

/**
 * Button — Figma "Primary Button" and its outline / soft / danger variants.
 *   <Button block>Continue</Button>
 *   <Button variant="outline" icon={Share2}>Share</Button>
 *   <Button to="/cart">View cart</Button>   (renders a Link)
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  block,
  icon: Icon,
  iconRight: IconRight,
  loading,
  disabled,
  to,
  className,
  children,
  type = 'button',
  ...rest
}) {
  const cls = cn(
    'inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap transition-colors select-none disabled:pointer-events-none',
    SIZES[size],
    VARIANTS[variant],
    block && 'w-full',
    className,
  );
  const iconSize = size === 'xs' ? 14 : size === 'sm' ? 16 : 18;
  const content = (
    <>
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin" aria-hidden />
      ) : (
        Icon && <Icon size={iconSize} aria-hidden />
      )}
      {children}
      {IconRight && <IconRight size={iconSize} aria-hidden />}
    </>
  );
  if (to && !disabled) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type={type}
      className={cls}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
}

/** Round icon button used in headers (share, delete, search). */
export function IconButton({
  icon: Icon,
  label,
  tone = 'plain',
  size = 40,
  className,
  badge,
  ...rest
}) {
  const tones = {
    plain: 'text-brand hover:bg-mint-2',
    outline: 'border border-line bg-white text-ink hover:bg-sand',
    soft: 'bg-mint text-brand hover:bg-mint-3',
    danger: 'bg-danger-wash text-danger hover:bg-danger/15',
    glass: 'bg-white/90 text-ink shadow-soft backdrop-blur hover:bg-white',
  };
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full transition-colors',
        tones[tone],
        className,
      )}
      style={{ width: size, height: size }}
      {...rest}
    >
      <Icon size={Math.round(size * 0.5)} aria-hidden />
      {badge ? (
        <span
          className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger ring-2 ring-white"
          aria-hidden
        />
      ) : null}
    </button>
  );
}
