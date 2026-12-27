import { cn } from '../../utils/classNames';
import { getInitials } from '../../utils/formatters';

export function Avatar({ name = 'Student', src, size = 'md', className }) {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'rounded-full border border-line object-cover shrink-0',
          sizes[size] || sizes.md,
          className
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-primary-soft font-semibold text-primary shrink-0 border border-primary/15',
        sizes[size] || sizes.md,
        className
      )}
      aria-label={name}
    >
      {getInitials(name)}
    </span>
  );
}

export function ToggleSwitch({ checked, onChange, label, id }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-smooth',
        checked ? 'bg-primary' : 'bg-line-strong'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-smooth',
          checked ? 'translate-x-5' : 'translate-x-0.5'
        )}
      />
    </button>
  );
}
