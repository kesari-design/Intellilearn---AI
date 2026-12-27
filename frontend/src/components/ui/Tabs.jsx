import { cn } from '../../utils/classNames';

export function Tabs({ items = [], value, onChange, variant = 'segmented', className }) {
  return (
    <div
      role="tablist"
      className={cn(
        variant === 'segmented'
          ? 'inline-flex max-w-full flex-wrap items-center gap-1 rounded-control border border-line bg-subtle/80 p-1'
          : 'flex max-w-full items-center gap-5 overflow-x-auto border-b border-line',
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(item.value)}
            className={cn(
              'inline-flex items-center gap-2 text-sm font-medium transition-smooth whitespace-nowrap',
              variant === 'segmented'
                ? cn(
                    'rounded-[8px] px-3 py-1.5',
                    active
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-ink-secondary hover:text-ink'
                  )
                : cn(
                    'border-b-2 px-0.5 pb-2.5 -mb-px',
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-ink-secondary hover:text-ink'
                  )
            )}
          >
            {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
