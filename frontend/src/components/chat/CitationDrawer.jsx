import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, FileText, X } from 'lucide-react';
import { Badge, Button } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

export function CitationDrawer({ citation, open, onClose }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !citation) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-popover animate-fade-up">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="space-y-0.5">
            <h3 className="text-base font-semibold text-ink">
              {t('chat.citationDrawerTitle')}
            </h3>
            <p className="text-xs text-ink-muted">{citation.docTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-control border border-line bg-canvas/70 p-3">
              <p className="text-[11px] font-medium text-ink-muted">{t('chat.citationPage')}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-primary">
                p. {citation.page}
              </p>
            </div>
            <div className="rounded-control border border-line bg-canvas/70 p-3">
              <p className="text-[11px] font-medium text-ink-muted">{t('chat.citationChapter')}</p>
              <p className="mt-0.5 text-sm font-bold text-ink">
                {citation.chapter || '—'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{t('chat.citationExcerpt')}</span>
            </div>
            <blockquote className="rounded-card border border-primary/20 bg-primary-soft/35 p-4 text-sm leading-relaxed text-ink">
              “{citation.excerpt}”
            </blockquote>
          </div>

          <div className="flex items-center gap-2 rounded-control border border-line bg-subtle/60 p-3 text-xs text-ink-secondary">
            <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-medium">{citation.docTitle}</span>
            <Badge tone="neutral" className="ml-auto">p. {citation.page}</Badge>
          </div>
        </div>

        <div className="border-t border-line p-4">
          <Link to="/app/documents" onClick={onClose}>
            <Button variant="secondary" rightIcon={ExternalLink} className="w-full">
              {t('chat.viewInLibrary')}
            </Button>
          </Link>
        </div>
      </aside>
    </div>
  );
}
