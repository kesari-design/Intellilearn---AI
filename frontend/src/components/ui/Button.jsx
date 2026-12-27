import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/classNames';

const variants = {
  primary:
    'bg-primary text-white hover:bg-primary-hover shadow-sm border border-transparent',
  secondary:
    'bg-surface text-ink border border-line hover:bg-subtle hover:border-line-strong',
  ghost:
    'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink border border-transparent',
  soft:
    'bg-primary-soft text-primary hover:bg-primary/15 border border-transparent',
  danger:
    'bg-danger text-white hover:opacity-90 border border-transparent',
  gradient:
    'bg-brand-gradient text-white shadow-sm hover:opacity-95 border border-transparent',
};

const sizes = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-[9px]',
  md: 'h-10 px-4 text-sm gap-2 rounded-control',
  lg: 'h-11 px-5 text-sm gap-2 rounded-control font-semibold',
  icon: 'h-9 w-9 p-0 rounded-control',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    className,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    type = 'button',
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-smooth select-none whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
      {!loading && RightIcon ? (
        <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
    </button>
  );
});
