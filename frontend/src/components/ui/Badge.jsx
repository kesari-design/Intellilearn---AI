import { cn } from '../../utils/classNames';

const tones = {
  neutral: 'bg-subtle text-ink-secondary border-line',
  primary: 'bg-primary-soft text-primary border-primary/15',
  secondary: 'bg-secondary-soft text-secondary border-secondary/15',
  accent: 'bg-accent-soft text-accent border-accent/15',
  success: 'bg-success-soft text-success border-success/20',
  warning: 'bg-warning-soft text-warning border-warning/20',
  danger: 'bg-danger-soft text-danger border-danger/20',
};

export function Badge({ tone = 'neutral', icon: Icon, dot = false, className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        tones[tone] || tones.neutral,
        className
      )}
    >
      {dot ? (
        <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
