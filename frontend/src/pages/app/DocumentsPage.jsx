import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, FileText, FileUp, RotateCcw } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
} from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { StatCard } from '../../components/common/StatCard';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { UploadDropzone } from '../../components/documents/UploadDropzone';
import { DocumentFilters } from '../../components/documents/DocumentFilters';
import { DocumentCard } from '../../components/documents/DocumentCard';
import { PdfPreviewModal } from '../../components/documents/PdfPreviewModal';
import { ChaptersDrawer } from '../../components/documents/ChaptersDrawer';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  deleteDocument,
  listDocuments,
  resetPrototypeDocuments,
  retryDocumentIndexing,
  triggerDocumentDownload,
  uploadDocument,
} from '../../services/documentService';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';

export default function DocumentsPage() {
  const { t } = useLanguage();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [showUploader, setShowUploader] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const [previewDoc, setPreviewDoc] = useState(null);
  const [chaptersDoc, setChaptersDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [retryingId, setRetryingId] = useState(null);

  const debouncedSearch = useDebounce(search, 200);

  // Sync top-bar global search query param changes
  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null && q !== search) {
      setSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const items = await listDocuments();
      setDocuments(items);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const subjects = useMemo(() => {
    const unique = new Set(documents.map((d) => d.subject).filter(Boolean));
    return Array.from(unique).sort();
  }, [documents]);

  const stats = useMemo(() => {
    const total = documents.length;
    const ready = documents.filter((d) => d.status === 'ready').length;
    const pending = documents.filter((d) => d.status === 'processing' || d.status === 'queued').length;
    const pages = documents.reduce((acc, d) => acc + (Number(d.pages) || 0), 0);
    return { total, ready, pending, pages };
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = documents.filter((doc) => {
      if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
      if (subjectFilter !== 'all' && doc.subject !== subjectFilter) return false;
      if (!query) return true;
      return (
        doc.title.toLowerCase().includes(query) ||
        doc.fileName.toLowerCase().includes(query) ||
        doc.subject.toLowerCase().includes(query)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'pages') return (b.pages || 0) - (a.pages || 0);
      if (sortBy === 'progress') return (b.progress || 0) - (a.progress || 0);
      return new Date(b.uploadedAt) - new Date(a.uploadedAt);
    });
  }, [documents, debouncedSearch, subjectFilter, statusFilter, sortBy]);

  const hasActiveFilters =
    Boolean(search.trim()) || subjectFilter !== 'all' || statusFilter !== 'all';

  const handleClearFilters = () => {
    setSearch('');
    setSubjectFilter('all');
    setStatusFilter('all');
    if (searchParams.has('q')) {
      searchParams.delete('q');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleUploadFile = async (file, subject, onProgress) => {
    const created = await uploadDocument({ file, subject, onProgress });
    setDocuments((prev) => [created, ...prev]);
    toast.success(`"${created.title}" ${t('documents.uploadSuccess')}`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocument(deleteTarget.id);
      setDocuments((prev) => prev.filter((doc) => doc.id !== deleteTarget.id));
      toast.info(`"${deleteTarget.title}" ${t('documents.deleteSuccess')}`);
      if (previewDoc?.id === deleteTarget.id) setPreviewDoc(null);
      if (chaptersDoc?.id === deleteTarget.id) setChaptersDoc(null);
      setDeleteTarget(null);
    } catch {
      toast.error(t('states.errorDescription'));
    } finally {
      setDeleting(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      await triggerDocumentDownload(doc);
      toast.info(`${t('documents.downloadStarted')} ${doc.fileName}`);
    } catch (err) {
      toast.error(err?.message || t('states.errorDescription'));
    }
  };

  const handleRetryIndexing = async (doc) => {
    setRetryingId(doc.id);
    toast.info(`${t('documents.retryStarted')} ${doc.title}`);
    try {
      const updated = await retryDocumentIndexing(doc.id);
      if (updated) {
        setDocuments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        toast.success(`"${updated.title}" ${t('documents.retrySuccess')}`);
      }
    } catch {
      toast.error(t('states.errorDescription'));
    } finally {
      setRetryingId(null);
    }
  };

  const handleResetLibrary = () => {
    const restored = resetPrototypeDocuments();
    setDocuments(restored);
    handleClearFilters();
    toast.success(t('states.successSaved'));
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('documents.pageTitle')}
          subtitle={t('documents.pageSubtitle')}
          actions={
            <>
              {USE_PROTOTYPE_DATA ? (
                <Button variant="ghost" size="sm" leftIcon={RotateCcw} onClick={handleResetLibrary}>
                  {t('documents.resetLibrary')}
                </Button>
              ) : null}
              <Button
                variant={showUploader ? 'secondary' : 'primary'}
                leftIcon={FileUp}
                onClick={() => setShowUploader((prev) => !prev)}
              >
                {showUploader ? t('documents.hideDropzone') : t('documents.uploadBtn')}
              </Button>
            </>
          }
        />

        {/* Compact KPI Strip */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t('documents.statTotal')}
            value={stats.total}
            icon={FileText}
            tone="primary"
          />
          <StatCard
            label={t('documents.statIndexed')}
            value={stats.ready}
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            label={t('documents.statProcessing')}
            value={stats.pending}
            icon={Clock}
            tone="secondary"
          />
          <StatCard
            label={t('documents.statPages')}
            value={stats.pages}
            icon={BookOpen}
            tone="accent"
          />
        </section>

        {/* Drag-and-Drop PDF Uploader */}
        {showUploader ? (
          <UploadDropzone
            onUploadFile={handleUploadFile}
            onClose={() => setShowUploader(false)}
          />
        ) : null}

        {/* Search & Filters */}
        <DocumentFilters
          search={search}
          onSearchChange={setSearch}
          subject={subjectFilter}
          onSubjectChange={setSubjectFilter}
          subjects={subjects}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          resultCount={filteredDocuments.length}
        />

        {/* Library Grid / List */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <Card key={idx} className="space-y-4">
                <div className="flex justify-between">
                  <Skeleton className="h-10 w-10" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-2 w-full" />
              </Card>
            ))}
          </div>
        ) : error ? (
          <ErrorState onRetry={loadDocuments} />
        ) : filteredDocuments.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={hasActiveFilters ? t('documents.emptyFilterTitle') : t('states.emptyTitle')}
            description={
              hasActiveFilters ? t('documents.emptyFilterDesc') : t('states.emptyDescription')
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={handleClearFilters}>
                  {t('documents.clearFilters')}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={FileUp}
                  onClick={() => setShowUploader(true)}
                >
                  {t('documents.uploadBtn')}
                </Button>
              )
            }
          />
        ) : viewMode === 'list' ? (
          <div className="space-y-3">
            {filteredDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                viewMode="list"
                onPreview={setPreviewDoc}
                onViewChapters={setChaptersDoc}
                onDownload={handleDownload}
                onDelete={setDeleteTarget}
                onRetry={handleRetryIndexing}
                retrying={retryingId === doc.id}
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                viewMode="grid"
                onPreview={setPreviewDoc}
                onViewChapters={setChaptersDoc}
                onDownload={handleDownload}
                onDelete={setDeleteTarget}
                onRetry={handleRetryIndexing}
                retrying={retryingId === doc.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <PdfPreviewModal
        doc={previewDoc}
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        onDownload={handleDownload}
      />

      {/* Chapters Drawer */}
      <ChaptersDrawer
        doc={chaptersDoc}
        open={Boolean(chaptersDoc)}
        onClose={() => setChaptersDoc(null)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t('documents.deleteConfirmTitle')}
        description={
          deleteTarget
            ? `${deleteTarget.title} — ${t('documents.deleteConfirmBody')}`
            : t('documents.deleteConfirmBody')
        }
        confirmLabel={t('documents.deleteConfirmBtn')}
        loading={deleting}
      />
    </DashboardLayout>
  );
}
