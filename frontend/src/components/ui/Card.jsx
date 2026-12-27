import { cn } from '../../utils/classNames';

export function Card({
  interactive = false,
  subtle = false,
  padding = 'md',
  className,
  children,
  ...props
}) {
  const paddings = {
    none: 'p-0',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6 sm:p-7',
  };

  return (
    <div
      className={cn(
        'rounded-card border border-line transition-smooth',
        subtle ? 'bg-subtle/70' : 'bg-surface shadow-card',
        interactive && 'hover:border-line-strong hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer',
        paddings[padding] || paddings.md,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
