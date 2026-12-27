import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpenText, MessageSquareText, X } from 'lucide-react';
import { Badge, Button, ProgressBar } from '../ui';
import { StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';

export function ChaptersDrawer({ doc, open, onClose }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-popover animate-fade-up">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 space-y-1">
            <h3 className="text-base font-semibold text-ink">
              {t('documents.chaptersDrawerTitle')}
            </h3>
            <p className="truncate text-xs font-medium text-primary">{doc.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{doc.subject}</Badge>
            <StatusBadge status={doc.status} />
            <span className="text-xs text-ink-muted">
              {doc.pages} {t('common.pages')}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-ink-secondary">
            {t('documents.chaptersDrawerSubtitle')}
          </p>

          <div className="space-y-3">
            {(doc.chapters || []).map((ch, idx) => (
              <div
                key={ch.id}
                className="space-y-3 rounded-card border border-line bg-canvas/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                      Ch {idx + 1} · p. {ch.pages}
                    </span>
                    <h4 className="text-sm font-semibold text-ink">{ch.title}</h4>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-ink-secondary">
                    {ch.progress || 0}%
                  </span>
                </div>

                <ProgressBar value={ch.progress || 0} />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link to="/app/chat" onClick={onClose}>
                    <Button variant="soft" size="sm" leftIcon={MessageSquareText}>
                      {t('documents.askAi')}
                    </Button>
                  </Link>
                  <Link to="/app/summaries" onClick={onClose}>
                    <Button variant="ghost" size="sm" leftIcon={BookOpenText}>
                      {t('documents.previewOpenSummary')}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
