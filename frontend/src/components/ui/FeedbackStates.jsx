import { Inbox, AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from './Button';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  const { t } = useLanguage();

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h4 className="text-sm font-semibold text-ink">{title || t('states.emptyTitle')}</h4>
      <p className="mt-1 max-w-sm text-sm text-ink-secondary">
        {description || t('states.emptyDescription')}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, description, onRetry, className }) {
  const { t } = useLanguage();

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-danger/25 bg-danger-soft/50 px-6 py-10 text-center',
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h4 className="text-sm font-semibold text-ink">{title || t('states.errorTitle')}</h4>
      <p className="mt-1 max-w-sm text-sm text-ink-secondary">
        {description || t('states.errorDescription')}
      </p>
      {onRetry ? (
        <Button variant="secondary" size="sm" leftIcon={RotateCcw} onClick={onRetry} className="mt-4">
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}
