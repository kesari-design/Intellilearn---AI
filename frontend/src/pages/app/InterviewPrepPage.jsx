import { useEffect, useState } from 'react';
import { BriefcaseBusiness, Download, Printer, Sparkles } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { CitationChip, PageHeader } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { listDocuments } from '../../services/documentService';
import { generateInterviewQuestions } from '../../services/learningService';
import { downloadMarkdown, downloadTxt, exportPrintablePdf } from '../../utils/downloadHelpers';

export default function InterviewPrepPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [difficulty, setDifficulty] = useState('mixed');
  const [count, setCount] = useState(6);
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
      .catch(() => setError(t('interviewPrep.errorHint')))
      .finally(() => setLoadingDocs(false));
  }, [t]);

  const activeDoc = documents.find((d) => String(d.id) === String(selectedDocId));

  const handleGenerate = async () => {
    if (!activeDoc) return;
    setGenerating(true);
    setError('');
    toast.info(t('interviewPrep.generating'));
    try {
      const data = await generateInterviewQuestions({
        documentId: activeDoc.id,
        docTitle: activeDoc.title,
        language: lang,
        difficulty,
        count,
      });
      setResult(data);
    } catch (err) {
      setError(err?.message || t('interviewPrep.errorHint'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('interviewPrep.pageTitle')}
          subtitle={t('interviewPrep.pageSubtitle')}
        />

        <Card className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              <span>{t('documents.pageTitle')}</span>
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>{doc.title}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              <span>{t('interviewPrep.difficultyLabel')}</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="mixed">{t('interviewPrep.allLevels')}</option>
                <option value="basic">{t('interviewPrep.basic')}</option>
                <option value="intermediate">{t('interviewPrep.intermediate')}</option>
                <option value="advanced">{t('interviewPrep.advanced')}</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              <span>{t('interviewPrep.countLabel')}</span>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                {[4, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>

          <Button
            variant="gradient"
            leftIcon={Sparkles}
            loading={generating}
            disabled={!activeDoc}
            onClick={handleGenerate}
          >
            {t('interviewPrep.generateBtn')}
          </Button>
        </Card>

        {loadingDocs ? (
          <Skeleton className="h-48 w-full rounded-card" />
        ) : error ? (
          <ErrorState description={error} onRetry={handleGenerate} />
        ) : generating ? (
          <Card padding="lg" className="space-y-3">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </Card>
        ) : !result ? (
          <EmptyState
            icon={BriefcaseBusiness}
            title={t('interviewPrep.pageTitle')}
            description={t('interviewPrep.emptyHint')}
          />
        ) : (
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-ink">{activeDoc?.title}</h2>
                <Badge tone="accent">{difficulty}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Download}
                  onClick={() => downloadMarkdown(result.content, `${activeDoc?.title}-interview-qa`)}
                >
                  {t('revisionNotes.exportMd')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Download}
                  onClick={() => downloadTxt(result.content, `${activeDoc?.title}-interview-qa`)}
                >
                  {t('revisionNotes.exportTxt')}
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  leftIcon={Printer}
                  onClick={() => exportPrintablePdf(`${activeDoc?.title} — Interview Questions`, result.content)}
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
