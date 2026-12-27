import { Link } from 'react-router-dom';
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  MessageSquareText,
  RotateCcw,
  ScanText,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, ProgressBar } from '../ui';
import { StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatFileSize, formatShortDate } from '../../utils/formatters';

export function DocumentCard({
  doc,
  viewMode = 'grid',
  onPreview,
  onViewChapters,
  onDownload,
  onDelete,
  onRetry,
  retrying = false,
}) {
  const { t, lang } = useLanguage();

  const statusHint =
    doc.status === 'processing'
      ? t('documents.processingHint')
      : doc.status === 'queued'
        ? t('documents.queuedHint')
        : doc.status === 'failed'
          ? t('documents.failedHint')
          : null;

  if (viewMode === 'list') {
    return (
      <Card
        padding="sm"
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between hover:border-line-strong"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <button
            type="button"
            onClick={() => onPreview(doc)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary hover:bg-primary/15 transition-smooth"
            aria-label={t('common.preview')}
          >
            <FileText className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onPreview(doc)}
                className="truncate text-left text-sm font-semibold text-ink hover:text-primary transition-smooth"
              >
                {doc.title}
              </button>
              <StatusBadge status={doc.status} />
              {doc.isOcr ? (
                <Badge tone="secondary" icon={ScanText}>
                  {t('documents.ocrBadge')}
                </Badge>
              ) : null}
              {doc.hasLocalFile ? (
                <Badge tone="accent">{t('documents.realPdfBadge')}</Badge>
              ) : null}
            </div>
            <p className="truncate text-xs text-ink-muted">
              {doc.subject} · {doc.pages} {t('common.pages')} · {doc.chapters?.length || 0}{' '}
              {t('common.chapters')} · {formatFileSize(doc.sizeBytes)} ·{' '}
              {formatShortDate(doc.uploadedAt, lang)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
          {doc.status === 'failed' ? (
            <Button
              variant="soft"
              size="sm"
              leftIcon={RotateCcw}
              loading={retrying}
              onClick={() => onRetry(doc)}
            >
              {t('documents.retryIndex')}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" leftIcon={Eye} onClick={() => onPreview(doc)}>
              {t('common.preview')}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            leftIcon={BookOpen}
            onClick={() => onViewChapters(doc)}
          >
            {t('documents.viewChapters')}
          </Button>
          <button
            type="button"
            onClick={() => onDownload(doc)}
            aria-label={t('common.download')}
            title={t('common.download')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(doc)}
            aria-label={t('common.delete')}
            title={t('common.delete')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-4 hover:border-line-strong hover:shadow-card-hover">
      <div className="space-y-3">
        {/* Top Row: Icon + Status */}
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPreview(doc)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary-soft text-primary hover:bg-primary/15 transition-smooth"
            aria-label={t('common.preview')}
          >
            <FileText className="h-5 w-5" />
          </button>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {doc.hasLocalFile ? (
              <Badge tone="accent">{t('documents.realPdfBadge')}</Badge>
            ) : doc.isOcr ? (
              <Badge tone="secondary" icon={ScanText}>
                {t('documents.ocrBadge')}
              </Badge>
            ) : null}
            <StatusBadge status={doc.status} />
          </div>
        </div>

        {/* Title & Metadata */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onPreview(doc)}
            className="line-clamp-2 text-left text-sm font-semibold leading-snug text-ink hover:text-primary transition-smooth"
          >
            {doc.title}
          </button>
          <p className="truncate font-mono text-[11px] text-ink-muted">{doc.fileName}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary">
          <Badge tone="neutral">{doc.subject}</Badge>
          <span>{doc.pages} {t('common.pages')}</span>
          <span aria-hidden="true">·</span>
          <span>{formatFileSize(doc.sizeBytes)}</span>
        </div>

        {statusHint ? (
          <p
            className={
              doc.status === 'failed'
                ? 'rounded-control bg-danger-soft/70 px-2.5 py-1.5 text-xs text-danger'
                : 'rounded-control bg-subtle/80 px-2.5 py-1.5 text-xs text-ink-secondary'
            }
          >
            {statusHint}
          </p>
        ) : null}
      </div>

      {/* Progress & Actions */}
      <div className="space-y-3 border-t border-line pt-3">
        <ProgressBar
          value={doc.progress}
          label={`${doc.chapters?.length || 0} ${t('common.chapters')}`}
          showValue
          tone={doc.status === 'ready' ? 'primary' : doc.status === 'failed' ? 'warning' : 'secondary'}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {doc.status === 'failed' ? (
              <Button
                variant="soft"
                size="sm"
                leftIcon={RotateCcw}
                loading={retrying}
                onClick={() => onRetry(doc)}
              >
                {t('documents.retryIndex')}
              </Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" leftIcon={Eye} onClick={() => onPreview(doc)}>
                  {t('common.preview')}
                </Button>
                <Link to="/app/chat">
                  <Button variant="soft" size="sm" leftIcon={MessageSquareText}>
                    {t('documents.askAi')}
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onViewChapters(doc)}
              title={t('documents.viewChapters')}
              aria-label={t('documents.viewChapters')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDownload(doc)}
              title={t('common.download')}
              aria-label={t('common.download')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(doc)}
              title={t('common.delete')}
              aria-label={t('common.delete')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
