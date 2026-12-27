import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Layers,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  ProgressBar,
  Skeleton,
  Tabs,
  ToggleSwitch,
} from '../components/ui';
import { Logo } from '../components/common/Logo';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { ThemeToggle } from '../components/common/ThemeToggle';
import {
  CitationChip,
  PageHeader,
  PrototypeBadge,
  StatusBadge,
} from '../components/common/SharedWidgets';
import { StatCard } from '../components/common/StatCard';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from '../context/ToastContext';
import { listDocuments } from '../services/documentService';
import { formatFileSize } from '../utils/formatters';

const tokenSwatches = [
  { name: 'Primary', token: '--color-primary', className: 'bg-primary' },
  { name: 'Secondary', token: '--color-secondary', className: 'bg-secondary' },
  { name: 'Accent', token: '--color-accent', className: 'bg-accent' },
  { name: 'Success', token: '--color-success', className: 'bg-success' },
  { name: 'Warning', token: '--color-warning', className: 'bg-warning' },
  { name: 'Danger', token: '--color-danger', className: 'bg-danger' },
  { name: 'Canvas', token: '--color-bg-canvas', className: 'bg-canvas border border-line' },
  { name: 'Surface', token: '--color-bg-surface', className: 'bg-surface border border-line' },
];

export default function DesignSystemShowcase() {
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docError, setDocError] = useState(false);

  const loadSampleDocs = async () => {
    setLoadingDocs(true);
    setDocError(false);
    try {
      const items = await listDocuments();
      setDocuments(items);
    } catch {
      setDocError(true);
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    loadSampleDocs();
  }, []);

  const filteredDocs = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchValue.trim().toLowerCase()) ||
    doc.subject.toLowerCase().includes(searchValue.trim().toLowerCase())
  );

  const tabItems = [
    { value: 'overview', label: t('showcase.tabOverview'), icon: Layers },
    { value: 'citations', label: t('showcase.tabCitations'), icon: FileText },
    { value: 'notes', label: t('showcase.tabNotes'), icon: BookOpen },
  ];

  const tabContent = {
    overview: t('showcase.tabOverviewText'),
    citations: t('showcase.tabCitationsText'),
    notes: t('showcase.tabNotesText'),
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          <Logo className="min-w-0 shrink" />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <PrototypeBadge className="hidden sm:inline-flex" />
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Hero Intro */}
        <section className="relative overflow-hidden rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8">
          <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <Badge tone="primary" icon={Sparkles}>
                {t('showcase.badge')}
              </Badge>
              <PageHeader
                title={t('showcase.title')}
                subtitle={t('showcase.subtitle')}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="gradient" onClick={() => setModalOpen(true)}>
                {t('showcase.openModal')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => toast.success(t('showcase.toastSuccessMsg'))}
              >
                {t('showcase.triggerSuccess')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => toast.error(t('showcase.toastErrorMsg'))}
              >
                {t('showcase.triggerError')}
              </Button>
            </div>
          </div>
        </section>

        {/* KPI Cards Preview */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t('dashboard.totalDocuments')}
            value={documents.length || 3}
            delta={t('showcase.deltaDocs')}
            icon={FileText}
            tone="primary"
          />
          <StatCard
            label={t('dashboard.learningHours')}
            value="14.5h"
            delta="+18%"
            icon={Clock}
            tone="secondary"
          />
          <StatCard
            label={t('dashboard.quizPerformance')}
            value="88%"
            delta="+6%"
            icon={Target}
            tone="accent"
          />
          <StatCard
            label={t('dashboard.learningStreak')}
            value={`12 ${t('dashboard.days')}`}
            delta={t('showcase.deltaStreak')}
            icon={Flame}
            tone="success"
          />
        </section>

        {/* Color Tokens */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            {t('showcase.sectionTokens')}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {tokenSwatches.map((swatch) => (
              <Card key={swatch.token} padding="sm" className="space-y-2.5">
                <div className={`h-12 w-full rounded-[10px] ${swatch.className}`} />
                <div>
                  <p className="text-xs font-semibold text-ink">{swatch.name}</p>
                  <p className="truncate font-mono text-[10px] text-ink-muted">{swatch.token}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Typography & Interactive Primitives */}
        <section className="grid gap-6 lg:grid-cols-2">
          <Card padding="lg" className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">
                {t('showcase.sectionTypography')}
              </h2>
              <Badge tone="neutral">{lang === 'te' ? 'Noto Sans Telugu' : 'Plus Jakarta Sans + Inter'}</Badge>
            </div>
            <div className="space-y-3 border-t border-line pt-4">
              <p className="font-display text-2xl font-bold tracking-tight text-ink">
                {t('showcase.typographySampleHeading')}
              </p>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {t('showcase.typographySampleBody')}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <CitationChip
                  docTitle="Deep Learning Ch 1-4"
                  page={24}
                  chapter="Ch 2"
                  onClick={() => setModalOpen(true)}
                />
                <StatusBadge status="ready" />
                <StatusBadge status="processing" />
                <StatusBadge status="hard" />
              </div>
            </div>
          </Card>

          <Card padding="lg" className="space-y-5">
            <h2 className="text-lg font-semibold text-ink">
              {t('showcase.sectionControls')}
            </h2>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary">{t('common.save')}</Button>
                <Button variant="secondary">{t('common.cancel')}</Button>
                <Button variant="soft" leftIcon={Sparkles}>{t('showcase.aiAssist')}</Button>
                <Button variant="ghost">{t('common.learnMore')}</Button>
                <Button variant="danger" size="sm">{t('common.delete')}</Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('showcase.sampleInputLabel')}
                  placeholder={t('showcase.sampleInputPlaceholder')}
                  leftIcon={Search}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                />
                <Input
                  label={t('showcase.samplePasswordLabel')}
                  type="password"
                  defaultValue="IntelliLearn2026"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                <Tabs items={tabItems} value={activeTab} onChange={setActiveTab} />
                <div className="flex items-center gap-3">
                  <Avatar name="Kesari" size="sm" />
                  <ToggleSwitch
                    checked={notificationsOn}
                    onChange={setNotificationsOn}
                    label={t('showcase.toggleNotifications')}
                  />
                </div>
              </div>
              <p className="rounded-control border border-line bg-subtle/60 px-3.5 py-2.5 text-sm text-ink-secondary">
                {tabContent[activeTab]}
              </p>
            </div>
          </Card>
        </section>

        {/* Prototype Data Adapter Preview */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink">
              {t('showcase.sectionData')}
            </h2>
            <span className="text-xs font-medium text-ink-muted">
              {documents.length} {t('showcase.docsLoaded')}
            </span>
          </div>

          {loadingDocs ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <Card key={idx} className="space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-2 w-full" />
                </Card>
              ))}
            </div>
          ) : docError ? (
            <ErrorState onRetry={loadSampleDocs} />
          ) : filteredDocs.length === 0 ? (
            <EmptyState
              action={
                <Button variant="secondary" size="sm" onClick={() => setSearchValue('')}>
                  {t('common.reset')}
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {filteredDocs.map((doc) => (
                <Card key={doc.id} interactive className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <StatusBadge status={doc.status} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{doc.title}</h3>
                      <p className="text-xs text-ink-muted">
                        {doc.subject} · {doc.pages} {t('common.pages')} · {formatFileSize(doc.sizeBytes)}
                      </p>
                    </div>
                  </div>
                  <ProgressBar
                    value={doc.progress}
                    label={`${doc.chapters.length} ${t('common.chapters')}`}
                    showValue
                    tone={doc.status === 'ready' ? 'primary' : 'warning'}
                  />
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Feedback States + Next Phase Footer */}
        <section className="grid gap-6 md:grid-cols-2">
          <EmptyState className="h-full" />
          <ErrorState className="h-full" onRetry={loadSampleDocs} />
        </section>

        <Card subtle className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">{t('showcase.phaseStatusTitle')}</p>
              <p className="text-xs text-ink-secondary">{t('showcase.phaseNext')}</p>
            </div>
          </div>
          <PrototypeBadge />
        </Card>
      </main>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('showcase.modalTitle')}
        description={t('brand.tagline')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                toast.success(t('states.successSaved'));
              }}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-secondary">{t('showcase.modalBody')}</p>
          <div className="rounded-control border border-line bg-subtle/70 p-3.5 text-xs text-ink-secondary">
            <span className="font-mono font-medium text-primary">[Deep Learning Ch 1-4 · p. 24]</span>{' '}
            {t('showcase.modalExcerpt')}
          </div>
        </div>
      </Modal>
    </div>
  );
}
