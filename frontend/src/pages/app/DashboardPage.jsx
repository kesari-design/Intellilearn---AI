import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenText,
  Clock,
  FileText,
  FileUp,
  Flame,
  GraduationCap,
  MessageSquareText,
  Sparkles,
  Target,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ProgressBar,
  Skeleton,
} from '../../components/ui';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/SharedWidgets';
import { WeeklyProgressChart } from '../../components/charts/WeeklyProgressChart';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { getDashboardSummary } from '../../services/analyticsService';
import { listDocuments } from '../../services/documentService';
import { formatFileSize } from '../../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [summary, setSummary] = useState(null);
  const [recentDocs, setRecentDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const firstName = (user?.fullName || 'Student').trim().split(/\s+/)[0];

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [summaryRes, docsRes] = await Promise.all([
        getDashboardSummary(),
        listDocuments(),
      ]);
      setSummary(summaryRes);
      setRecentDocs(docsRes);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const quickActions = [
    {
      to: '/app/documents',
      icon: FileUp,
      title: t('dashboard.actionUploadTitle'),
      desc: t('dashboard.actionUploadDesc'),
      tone: 'bg-primary-soft text-primary',
    },
    {
      to: '/app/chat',
      icon: MessageSquareText,
      title: t('dashboard.actionChatTitle'),
      desc: t('dashboard.actionChatDesc'),
      tone: 'bg-secondary-soft text-secondary',
    },
    {
      to: '/app/summaries',
      icon: BookOpenText,
      title: t('dashboard.actionSummaryTitle'),
      desc: t('dashboard.actionSummaryDesc'),
      tone: 'bg-accent-soft text-accent',
    },
    {
      to: '/app/quizzes',
      icon: GraduationCap,
      title: t('dashboard.actionQuizTitle'),
      desc: t('dashboard.actionQuizDesc'),
      tone: 'bg-success-soft text-success',
    },
  ];

  const priorityBadge = (priority) => {
    if (priority === 'high') return <Badge tone="danger" dot>{t('dashboard.priorityHigh')}</Badge>;
    if (priority === 'medium') return <Badge tone="warning" dot>{t('dashboard.priorityMedium')}</Badge>;
    return <Badge tone="neutral" dot>{t('dashboard.priorityLow')}</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        {/* Personalized Welcome Banner */}
        <section className="relative overflow-hidden rounded-panel border border-line bg-surface p-6 shadow-card">
          <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
                {t('dashboard.welcome')}, {firstName}
              </h1>
              <p className="max-w-xl text-sm text-ink-secondary">
                {t('dashboard.welcomeSubtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/app/documents">
                <Button variant="secondary" leftIcon={FileUp}>
                  {t('dashboard.actionUploadTitle')}
                </Button>
              </Link>
              <Link to="/app/chat">
                <Button variant="gradient" leftIcon={Sparkles}>
                  {t('dashboard.actionChatTitle')}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((idx) => (
                <Card key={idx} className="space-y-4">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-3 w-24" />
                </Card>
              ))}
            </div>
            <Card className="space-y-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-[240px] w-full" />
            </Card>
          </div>
        ) : error ? (
          <ErrorState onRetry={loadData} />
        ) : (
          <>
            {/* KPI Stat Cards */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label={t('dashboard.totalDocuments')}
                value={summary?.totalDocuments ?? recentDocs.length}
                delta={t('dashboard.deltaDocs')}
                icon={FileText}
                tone="primary"
              />
              <StatCard
                label={t('dashboard.learningHours')}
                value={`${summary?.learningHours ?? 0}h`}
                delta={t('dashboard.deltaHours')}
                icon={Clock}
                tone="secondary"
              />
              <StatCard
                label={t('dashboard.quizPerformance')}
                value={`${summary?.quizAccuracy ?? 0}%`}
                delta={t('dashboard.deltaQuiz')}
                icon={Target}
                tone="accent"
              />
              <StatCard
                label={t('dashboard.learningStreak')}
                value={`${summary?.learningStreakDays ?? 0} ${t('dashboard.days')}`}
                delta={t('dashboard.deltaStreak')}
                icon={Flame}
                tone="success"
              />
            </section>

            {/* Quick Action Cards */}
            <section className="space-y-3">
              <h2 className="text-base font-semibold tracking-tight text-ink">
                {t('dashboard.quickActions')}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {quickActions.map(({ to, icon: Icon, title, desc, tone }) => (
                  <Link key={to} to={to} className="group focus-visible:rounded-card">
                    <Card
                      interactive
                      className="flex h-full items-start gap-3.5"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${tone}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-ink group-hover:text-primary transition-smooth">
                          {title}
                        </p>
                        <p className="text-xs text-ink-muted">{desc}</p>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>

            {/* Weekly Progress Chart + Recommended Topics */}
            <section className="grid gap-6 lg:grid-cols-12">
              <Card padding="lg" className="space-y-4 lg:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      {t('dashboard.weeklyProgress')}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {t('dashboard.weeklyProgressSub')}
                    </p>
                  </div>
                  <Badge tone="primary">{summary?.learningHours ?? 0}h {t('dashboard.thisWeekTotal')}</Badge>
                </div>
                <WeeklyProgressChart data={summary?.weeklyProgress || []} />
              </Card>

              <Card padding="lg" className="flex flex-col justify-between gap-4 lg:col-span-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-ink">
                      {t('dashboard.recommendedTopics')}
                    </h2>
                    <Link
                      to="/app/analytics"
                      className="text-xs font-medium text-primary hover:text-primary-hover"
                    >
                      {t('common.viewAll')}
                    </Link>
                  </div>

                  <div className="space-y-3">
                    {(summary?.recommendedTopics || []).map((item) => (
                      <Link
                        key={item.id}
                        to={item.targetRoute}
                        className="block rounded-control border border-line bg-canvas/70 p-3 hover:border-primary/35 hover:bg-surface transition-smooth"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-ink">{item.topic}</p>
                          <span className="shrink-0 font-mono text-xs font-semibold text-ink-secondary">
                            {item.accuracy}%
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-xs text-ink-muted">{item.subject}</span>
                          {priorityBadge(item.priority)}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </Card>
            </section>

            {/* Continue Learning + Recent Documents */}
            <section className="grid gap-6 lg:grid-cols-12">
              <Card padding="lg" className="space-y-4 lg:col-span-5">
                <h2 className="text-base font-semibold text-ink">
                  {t('dashboard.continueLearning')}
                </h2>

                <div className="space-y-3">
                  {(summary?.continueLearning || []).map((item) => (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-card border border-line bg-canvas/70 p-4"
                    >
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                        <p className="text-xs text-ink-muted">{item.chapter}</p>
                      </div>
                      <ProgressBar
                        value={item.progress}
                        label={`p. ${item.lastPage} / ${item.totalPages}`}
                        showValue
                      />
                      <div className="flex items-center justify-end gap-2">
                        <Link to={item.targetRoute}>
                          <Button variant="soft" size="sm" rightIcon={ArrowRight}>
                            {t('dashboard.resumeReading')}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card padding="lg" className="space-y-4 lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-ink">
                    {t('dashboard.recentDocuments')}
                  </h2>
                  <Link
                    to="/app/documents"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
                  >
                    {t('dashboard.viewLibrary')}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {recentDocs.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    action={
                      <Link to="/app/documents">
                        <Button variant="primary" size="sm" leftIcon={FileUp}>
                          {t('dashboard.actionUploadTitle')}
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="divide-y divide-line rounded-card border border-line">
                    {recentDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex flex-col gap-3 p-4 hover:bg-subtle/40 sm:flex-row sm:items-center sm:justify-between transition-smooth"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate text-sm font-semibold text-ink">{doc.title}</p>
                            <p className="text-xs text-ink-muted">
                              {doc.subject} · {doc.pages} {t('common.pages')} · {formatFileSize(doc.sizeBytes)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                          <StatusBadge status={doc.status} />
                          <Link to="/app/chat">
                            <Button variant="ghost" size="sm">
                              {t('dashboard.openChat')}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
