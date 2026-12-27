import { FileText, FlaskConical } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { useLanguage } from '../../i18n/LanguageContext';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';
import { cn } from '../../utils/classNames';

export function PrototypeBadge({ className }) {
  const { t } = useLanguage();
  if (!USE_PROTOTYPE_DATA) return null;
  return (
    <Badge tone="accent" icon={FlaskConical} className={className}>
      {t('brand.demoMode')}
    </Badge>
  );
}

export function StatusBadge({ status }) {
  const { t } = useLanguage();
  const map = {
    ready: { tone: 'success', label: t('status.ready') },
    processing: { tone: 'warning', label: t('status.processing') },
    queued: { tone: 'neutral', label: t('status.queued') },
    failed: { tone: 'danger', label: t('status.failed') },
    easy: { tone: 'success', label: t('status.easy') },
    medium: { tone: 'warning', label: t('status.medium') },
    hard: { tone: 'danger', label: t('status.hard') },
    learned: { tone: 'success', label: t('status.learned') },
    needsReview: { tone: 'accent', label: t('status.needsReview') },
  };
  const cfg = map[status] || { tone: 'neutral', label: status };
  return (
    <Badge tone={cfg.tone} dot>
      {cfg.label}
    </Badge>
  );
}

export function CitationChip({ docTitle, page, chapter, onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle/80 px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-primary/35 hover:bg-primary-soft hover:text-primary transition-smooth',
        className
      )}
    >
      <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="truncate max-w-[160px]">{docTitle}</span>
      <span className="font-mono text-[11px] text-ink-muted">
        p. {page}{chapter ? ` · ${chapter}` : ''}
      </span>
    </button>
  );
}

export function PageHeader({ title, subtitle, actions, className }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className
      )}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[26px]">
          {title}
        </h1>
        {subtitle ? (
          <p className="max-w-2xl text-sm text-ink-secondary">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
