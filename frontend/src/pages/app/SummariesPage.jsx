import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlignLeft,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  GraduationCap,
  Info,
  Layers,
  ListChecks,
  MessageSquareText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  Tabs,
} from '../../components/ui';
import { CitationChip, PageHeader } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { listDocuments } from '../../services/documentService';
import { getSummaryForDocument, regenerateSummary } from '../../services/learningService';
import { readBookmarks, toggleBookmarkItem } from '../../services/chatService';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';
import { cn } from '../../utils/classNames';

export default function SummariesPage() {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(documentId || '');
  const [summary, setSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('short');
  const [loading, setLoading] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState(() =>
    new Set(readBookmarks().map((b) => b.id))
  );
  const requestIdRef = useRef(0);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const docs = await listDocuments();
      const readyDocs = docs.filter((d) => d.status === 'ready');
      setDocuments(readyDocs);
      const initialId =
        documentId && readyDocs.some((d) => String(d.id) === String(documentId))
          ? String(documentId)
          : readyDocs[0]?.id != null
            ? String(readyDocs[0].id)
            : '';
      setSelectedDocId(initialId);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const loadSummary = useCallback(async (docId, mode = activeTab, language = lang) => {
    if (!docId) {
      setSummary(null);
      return;
    }
    const reqId = ++requestIdRef.current;
    setLoadingSummary(true);
    setError(false);
    try {
      const data = await getSummaryForDocument(docId, { lang: language, mode });
      if (reqId === requestIdRef.current) {
        setSummary(data);
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setError(true);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoadingSummary(false);
      }
    }
  }, [activeTab, lang]);

  useEffect(() => {
    if (selectedDocId) loadSummary(selectedDocId, activeTab, lang);
  }, [selectedDocId, activeTab, lang, loadSummary]);

  const handleDocChange = (nextId) => {
    setSelectedDocId(nextId);
    navigate(`/app/summaries/${nextId}`, { replace: true });
  };

  const tabItems = [
    { value: 'short', label: t('summaries.tabShort'), icon: Sparkles },
    { value: 'detailed', label: t('summaries.tabDetailed'), icon: AlignLeft },
    { value: 'chapter', label: t('summaries.tabChapter'), icon: BookOpen },
    { value: 'points', label: t('summaries.tabPoints'), icon: ListChecks },
    { value: 'exam', label: t('summaries.tabExam'), icon: GraduationCap },
  ];

  const getPlainTextForExport = () => {
    if (!summary) return '';
    const activeDoc = documents.find((d) => String(d.id) === String(selectedDocId));
    const title = activeDoc?.title || summary.title;

    if (activeTab === 'points' && (summary.importantPoints?.[lang] || []).length > 0) {
      return [
        `${title} — Important Points`,
        '',
        ...(summary.importantPoints[lang] || []).map((pt, i) => `${i + 1}. ${pt}`),
      ].join('\n');
    }
    if (
      activeTab === 'exam' &&
      ((summary.examNotes?.terms || []).length > 0 || (summary.examNotes?.questions || []).length > 0)
    ) {
      return [
        `${title} — Exam Notes`,
        '',
        'Key Terms & Formulas:',
        ...(summary.examNotes?.terms || []).map((tm) => `• ${tm.term}: ${tm.detail}`),
        '',
        'Likely Exam Questions:',
        ...(summary.examNotes?.questions || []).map((q, i) => `${i + 1}. ${q}`),
      ].join('\n');
    }
    if (summary.isLive && summary.rawContent) {
      return `${title} — ${activeTab}\n\n${summary.rawContent}`;
    }

    if (activeTab === 'short') return `${title} — Short Summary\n\n${summary.short?.[lang] || ''}`;
    if (activeTab === 'detailed') return `${title} — Detailed Summary\n\n${summary.detailed?.[lang] || ''}`;
    if (activeTab === 'chapter') {
      return [
        `${title} — Chapter-wise Summary`,
        '',
        ...(summary.chapters || []).map((c) => `${c.title} (p. ${c.pages})\n${c.summary?.[lang] || ''}`),
      ].join('\n\n');
    }
    if (activeTab === 'points') {
      return [
        `${title} — Important Points`,
        '',
        ...(summary.importantPoints?.[lang] || []).map((pt, i) => `${i + 1}. ${pt}`),
      ].join('\n');
    }
    return [
      `${title} — Exam Notes`,
      '',
      'Key Terms & Formulas:',
      ...(summary.examNotes?.terms || []).map((tm) => `• ${tm.term}: ${tm.detail}`),
      '',
      'Likely Exam Questions:',
      ...(summary.examNotes?.questions || []).map((q, i) => `${i + 1}. ${q}`),
    ].join('\n');
  };

  const handleCopy = async () => {
    const text = getPlainTextForExport();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback ignored
    }
    setCopied(true);
    toast.success(t('summaries.copiedMsg'));
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleExport = () => {
    const text = getPlainTextForExport();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `intellilearn-${selectedDocId}-${activeTab}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.info(t('summaries.exportedMsg'));
  };

  const handleRegenerate = async () => {
    if (!selectedDocId) return;
    setRegenerating(true);
    toast.info(t('summaries.regenerating'));
    try {
      const fresh = await regenerateSummary(selectedDocId, { lang, mode: activeTab });
      setSummary(fresh);
      toast.success(t('states.successSaved'));
    } catch {
      toast.error(t('states.errorDescription'));
    } finally {
      setRegenerating(false);
    }
  };

  const bookmarkId = `bm-sum-${selectedDocId}-${activeTab}`;
  const isBookmarked = bookmarkedIds.has(bookmarkId);

  const handleToggleBookmark = () => {
    if (!summary) return;
    const activeDoc = documents.find((d) => String(d.id) === String(selectedDocId));
    const { saved, items } = toggleBookmarkItem({
      id: bookmarkId,
      type: 'summary',
      title: `${activeDoc?.title || summary.title} (${t(`summaries.tab${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`)})`,
      content: getPlainTextForExport(),
      docTitle: activeDoc?.title || summary.title,
      page: null,
      createdAt: new Date().toISOString(),
    });
    setBookmarkedIds(new Set(items.map((i) => i.id)));
    toast.success(saved ? t('summaries.bookmarkSaved') : t('summaries.bookmarkRemoved'));
  };

  const activeDoc = documents.find((d) => String(d.id) === String(selectedDocId));

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('summaries.pageTitle')}
          subtitle={t('summaries.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedDocId}
                onChange={(e) => handleDocChange(e.target.value)}
                aria-label={t('summaries.selectDocument')}
                className="h-10 max-w-[260px] rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        {loading ? (
          <Card className="space-y-4">
            <Skeleton className="h-10 w-full max-w-xl" />
            <Skeleton className="h-44 w-full" />
          </Card>
        ) : error ? (
          <ErrorState onRetry={loadDocs} />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={t('summaries.noSummaryTitle')}
            description={t('summaries.noSummaryDesc')}
            action={
              <Link to="/app/documents">
                <Button variant="primary" size="sm">
                  {t('chat.openDocuments')}
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            {/* Mode Tabs + Toolbar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Tabs items={tabItems} value={activeTab} onChange={setActiveTab} />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={copied ? Check : Copy}
                  onClick={handleCopy}
                >
                  {copied ? t('common.copied') : t('summaries.copyBtn')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Download}
                  onClick={handleExport}
                >
                  {t('summaries.exportBtn')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={Bookmark}
                  onClick={handleToggleBookmark}
                  className={cn(isBookmarked && 'bg-accent-soft text-accent')}
                >
                  {isBookmarked ? t('common.bookmarked') : t('common.bookmark')}
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  leftIcon={RefreshCw}
                  loading={regenerating}
                  onClick={handleRegenerate}
                >
                  {t('summaries.regenerateBtn')}
                </Button>
              </div>
            </div>

            {/* Summary Content Surface */}
            {loadingSummary || !summary ? (
              <Card padding="lg" className="space-y-4">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </Card>
            ) : (
              <Card padding="lg" className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                  <div className="space-y-0.5">
                    <h2 className="font-display text-lg font-bold text-ink">
                      {activeDoc?.title || summary.title}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {t('summaries.updatedLabel')}: {activeDoc?.pages || 0} {t('common.pages')} ·{' '}
                      {activeDoc?.chapters?.length || 0} {t('common.chapters')}
                    </p>
                  </div>
                  <Badge tone="primary">{lang === 'te' ? 'తెలుగు' : 'English'}</Badge>
                </div>

                {summary.isLive && activeTab !== 'points' && activeTab !== 'exam' ? (
                  <div className="space-y-4">
                    <div className="max-w-3xl whitespace-pre-wrap text-[15px] leading-8 text-ink">
                      {summary.rawContent}
                    </div>
                  </div>
                ) : null}

                {!summary.isLive && activeTab === 'short' ? (
                  <p className="max-w-3xl text-base leading-relaxed text-ink">
                    {summary.short?.[lang]}
                  </p>
                ) : null}

                {!summary.isLive && activeTab === 'detailed' ? (
                  <p className="max-w-3xl text-[15px] leading-8 text-ink-secondary">
                    {summary.detailed?.[lang]}
                  </p>
                ) : null}

                {!summary.isLive && activeTab === 'chapter' ? (
                  <div className="space-y-3">
                    {(summary.chapters || []).map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded-card border border-line bg-canvas/70 p-4 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-ink">{ch.title}</h3>
                          <Badge tone="neutral">p. {ch.pages}</Badge>
                        </div>
                        <p className="text-sm leading-relaxed text-ink-secondary">
                          {ch.summary?.[lang]}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}

                {activeTab === 'points' ? (
                  (summary.importantPoints?.[lang] || []).length > 0 ? (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-ink">
                        {t('summaries.keyTakeaways')}
                      </h3>
                      <ul className="space-y-2.5">
                        {(summary.importantPoints?.[lang] || []).map((point, idx) => (
                          <li
                            key={`${idx}-${point.slice(0, 24)}`}
                            className="flex items-start gap-3 rounded-control border border-line bg-canvas/70 px-4 py-3 text-sm leading-relaxed text-ink"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="rounded-card border border-line bg-canvas/70 p-5 text-sm text-ink-secondary space-y-3">
                      <p>{summary.rawContent || t('summaries.noSummaryDesc')}</p>
                      <Button variant="soft" size="sm" leftIcon={RefreshCw} onClick={handleRegenerate}>
                        {t('summaries.regenerateBtn')}
                      </Button>
                    </div>
                  )
                ) : null}

                {activeTab === 'exam' ? (
                  (summary.examNotes?.terms || []).length > 0 ||
                  (summary.examNotes?.questions || []).length > 0 ? (
                    <div className="grid gap-6 lg:grid-cols-2">
                      {(summary.examNotes?.terms || []).length > 0 ? (
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold text-ink">
                            {t('summaries.formulasAndTerms')}
                          </h3>
                          <div className="space-y-2.5">
                            {summary.examNotes.terms.map((item, idx) => (
                              <div
                                key={`${idx}-${item.term}`}
                                className="rounded-card border border-line bg-canvas/70 p-3.5 space-y-1"
                              >
                                <p className="font-mono text-xs font-semibold text-primary">
                                  {item.term}
                                </p>
                                <p className="text-sm text-ink-secondary">{item.detail}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {(summary.examNotes?.questions || []).length > 0 ? (
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold text-ink">
                            {t('summaries.likelyQuestions')}
                          </h3>
                          <ol className="space-y-2.5">
                            {summary.examNotes.questions.map((q, idx) => (
                              <li
                                key={`${idx}-${q.slice(0, 24)}`}
                                className="flex items-start gap-3 rounded-card border border-line bg-canvas/70 p-3.5 text-sm text-ink"
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs font-bold text-primary">
                                  {idx + 1}
                                </span>
                                <span className="leading-relaxed">{q}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="rounded-card border border-line bg-canvas/70 p-5 text-sm text-ink-secondary space-y-3">
                      <p>{summary.rawContent || t('summaries.noSummaryDesc')}</p>
                      <Button variant="soft" size="sm" leftIcon={RefreshCw} onClick={handleRegenerate}>
                        {t('summaries.regenerateBtn')}
                      </Button>
                    </div>
                  )
                ) : null}

                {summary.isLive && summary.citations?.length > 0 ? (
                  <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                    {summary.citations.map((cit) => (
                      <CitationChip
                        key={cit.id}
                        docTitle={cit.docTitle}
                        page={cit.page}
                        chapter={cit.chapter}
                      />
                    ))}
                  </div>
                ) : null}

                {/* Footer Info + Cross-links */}
                <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                  {USE_PROTOTYPE_DATA ? (
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t('summaries.prototypeNote')}</span>
                    </div>
                  ) : (
                    <span />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to="/app/flashcards">
                      <Button variant="secondary" size="sm" leftIcon={Layers}>
                        {t('summaries.createFlashcards')}
                      </Button>
                    </Link>
                    <Link to="/app/chat">
                      <Button variant="soft" size="sm" leftIcon={MessageSquareText}>
                        {t('summaries.askFollowUp')}
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
