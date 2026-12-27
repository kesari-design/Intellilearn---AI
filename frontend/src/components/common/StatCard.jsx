import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from '../ui/Card';
import { cn } from '../../utils/classNames';

export function StatCard({ label, value, delta, deltaPositive = true, icon: Icon, hint, tone = 'primary' }) {
  const iconTones = {
    primary: 'bg-primary-soft text-primary',
    secondary: 'bg-secondary-soft text-secondary',
    accent: 'bg-accent-soft text-accent',
    success: 'bg-success-soft text-success',
  };

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-secondary">{label}</p>
        {Icon ? (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]',
              iconTones[tone] || iconTones.primary
            )}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <div className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
          {value}
        </div>
        {delta || hint ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {delta ? (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium',
                  deltaPositive
                    ? 'bg-success-soft text-success'
                    : 'bg-danger-soft text-danger'
                )}
              >
                {deltaPositive ? (
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <TrendingDown className="h-3 w-3" aria-hidden="true" />
                )}
                {delta}
              </span>
            ) : null}
            {hint ? <span className="text-ink-muted">{hint}</span> : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
