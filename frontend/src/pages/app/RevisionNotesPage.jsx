import { useEffect, useState } from 'react';
import { Download, FileText, NotebookPen, Printer, Sparkles } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { CitationChip, PageHeader } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { listDocuments } from '../../services/documentService';
import { generateRevisionNotes } from '../../services/learningService';
import { downloadMarkdown, downloadTxt, exportPrintablePdf } from '../../utils/downloadHelpers';

export default function RevisionNotesPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [result, setResult] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listDocuments()
      .then((docs) => {
        const ready = docs.filter((d) => d.status === 'ready');
        setDocuments(ready);
        if (ready[0]) setSelectedDocId(String(ready[0].id));
      })
      .catch(() => setError(t('revisionNotes.errorHint')))
      .finally(() => setLoadingDocs(false));
  }, [t]);

  const activeDoc = documents.find((d) => String(d.id) === String(selectedDocId));

  const handleGenerate = async () => {
    if (!activeDoc) return;
    setGenerating(true);
    setError('');
    toast.info(t('revisionNotes.generating'));
    try {
      const data = await generateRevisionNotes({
        documentId: activeDoc.id,
        docTitle: activeDoc.title,
        language: lang,
      });
      setResult(data);
    } catch (err) {
      setError(err?.message || t('revisionNotes.errorHint'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('revisionNotes.pageTitle')}
          subtitle={t('revisionNotes.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="h-10 max-w-[240px] rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>{doc.title}</option>
                ))}
              </select>
              <Button
                variant="gradient"
                leftIcon={Sparkles}
                loading={generating}
                disabled={!activeDoc}
                onClick={handleGenerate}
              >
                {t('revisionNotes.generateBtn')}
              </Button>
            </div>
          }
        />

        {loadingDocs ? (
          <Skeleton className="h-48 w-full rounded-card" />
        ) : error ? (
          <ErrorState description={error} onRetry={handleGenerate} />
        ) : generating ? (
          <Card padding="lg" className="space-y-3">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </Card>
        ) : !result ? (
          <EmptyState
            icon={NotebookPen}
            title={t('revisionNotes.pageTitle')}
            description={t('revisionNotes.emptyHint')}
          />
        ) : (
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <h2 className="font-display text-lg font-bold text-ink">{activeDoc?.title}</h2>
                <Badge tone="primary">{lang === 'te' ? 'తెలుగు' : 'EN'}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Download}
                  onClick={() => downloadMarkdown(result.content, `${activeDoc?.title}-revision-notes`)}
                >
                  {t('revisionNotes.exportMd')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Download}
                  onClick={() => downloadTxt(result.content, `${activeDoc?.title}-revision-notes`)}
                >
                  {t('revisionNotes.exportTxt')}
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  leftIcon={Printer}
                  onClick={() => exportPrintablePdf(`${activeDoc?.title} — Revision Notes`, result.content)}
                >
                  {t('revisionNotes.exportPdf')}
                </Button>
              </div>
            </div>

            <div className="whitespace-pre-wrap text-sm leading-7 text-ink">
              {result.content}
            </div>

            {result.citations?.length > 0 ? (
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                {result.citations.map((cit) => (
                  <CitationChip key={cit.id} docTitle={cit.docTitle} page={cit.page} />
                ))}
              </div>
            ) : null}
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
