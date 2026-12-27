import { Link } from 'react-router-dom';
import { BookOpenText, Download, FileText, Info, MessageSquareText } from 'lucide-react';
import { Badge, Button, Modal, ProgressBar } from '../ui';
import { StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatFileSize, formatShortDate } from '../../utils/formatters';

export function PdfPreviewModal({ doc, open, onClose, onDownload }) {
  const { t, lang } = useLanguage();

  if (!doc) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={doc.title}
      description={doc.fileName}
      size="xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button variant="secondary" leftIcon={Download} onClick={() => onDownload(doc)}>
            {t('common.download')}
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/app/summaries" onClick={onClose}>
              <Button variant="secondary" leftIcon={BookOpenText}>
                {t('documents.previewOpenSummary')}
              </Button>
            </Link>
            <Link to="/app/chat" onClick={onClose}>
              <Button variant="primary" leftIcon={MessageSquareText}>
                {t('documents.previewAskAi')}
              </Button>
            </Link>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Metadata Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-control border border-line bg-canvas/70 p-3">
            <p className="text-[11px] font-medium text-ink-muted">{t('documents.previewPageCount')}</p>
            <p className="mt-0.5 font-display text-sm font-bold text-ink">{doc.pages}</p>
          </div>
          <div className="rounded-control border border-line bg-canvas/70 p-3">
            <p className="text-[11px] font-medium text-ink-muted">{t('documents.previewFileSize')}</p>
            <p className="mt-0.5 font-display text-sm font-bold text-ink">
              {formatFileSize(doc.sizeBytes)}
            </p>
          </div>
          <div className="rounded-control border border-line bg-canvas/70 p-3">
            <p className="text-[11px] font-medium text-ink-muted">{t('documents.previewUploaded')}</p>
            <p className="mt-0.5 font-display text-sm font-bold text-ink">
              {formatShortDate(doc.uploadedAt, lang)}
            </p>
          </div>
          <div className="rounded-control border border-line bg-canvas/70 p-3">
            <p className="text-[11px] font-medium text-ink-muted">{t('documents.previewLanguage')}</p>
            <p className="mt-0.5 font-display text-sm font-bold text-ink">
              {doc.language === 'bilingual' ? t('documents.languageBilingual') : t('documents.languageEn')}
            </p>
          </div>
        </div>

        {/* Real Uploaded PDF Inline Viewer vs Prototype Structured Preview */}
        {doc.previewUrl ? (
          <div className="overflow-hidden rounded-card border border-line bg-subtle">
            <iframe
              src={doc.previewUrl}
              title={doc.title}
              className="h-[460px] w-full bg-white"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-control border border-primary/20 bg-primary-soft/50 px-3.5 py-2.5 text-xs text-ink-secondary">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <p>{t('documents.previewPrototypeNote')}</p>
            </div>

            {/* Simulated Clean Page Preview */}
            <div className="space-y-3 rounded-card border border-line bg-canvas/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{t('documents.previewExcerptHeading')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{doc.subject}</Badge>
                  <StatusBadge status={doc.status} />
                </div>
              </div>
              <p className="border-l-2 border-primary/40 pl-3.5 text-sm leading-relaxed text-ink">
                {doc.excerpt}
              </p>
            </div>

            {/* Chapter Outline */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-ink">
                {t('documents.previewChaptersHeading')}
              </h4>
              <div className="divide-y divide-line rounded-card border border-line bg-surface">
                {(doc.chapters || []).map((chapter, idx) => (
                  <div key={chapter.id} className="space-y-2 p-3.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-ink">
                        <span className="mr-2 font-mono text-xs text-primary">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {chapter.title}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-ink-muted">
                        p. {chapter.pages}
                      </span>
                    </div>
                    <ProgressBar value={chapter.progress || 0} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
