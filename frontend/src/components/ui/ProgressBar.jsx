import { cn } from '../../utils/classNames';

export function ProgressBar({ value = 0, label, showValue = false, tone = 'primary', className }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const bars = {
    primary: 'bg-primary',
    secondary: 'bg-secondary',
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
  };

  return (
    <div className={cn('space-y-1.5', className)}>
      {label || showValue ? (
        <div className="flex items-center justify-between text-xs">
          {label ? <span className="font-medium text-ink-secondary">{label}</span> : <span />}
          {showValue ? <span className="font-mono text-ink-muted">{Math.round(clamped)}%</span> : null}
        </div>
      ) : null}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-subtle"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn('h-full rounded-full transition-smooth', bars[tone] || bars.primary)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function Skeleton({ className }) {
  return (
    <div
      className={cn('animate-pulse rounded-[10px] bg-subtle', className)}
      aria-hidden="true"
    />
  );
}
