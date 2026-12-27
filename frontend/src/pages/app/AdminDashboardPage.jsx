import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  CheckCircle2,
  FileText,
  GraduationCap,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, EmptyState, ErrorState, Input, Skeleton } from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { StatCard } from '../../components/common/StatCard';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  deleteStudentAccount,
  getAdminActivity,
  getAdminHealth,
  getAdminStats,
  getAdminUsers,
  updateStudentStatus,
} from '../../services/adminService';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';
import { formatShortDate } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [health, setHealth] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isAdmin = user?.role === 'ADMIN';

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, u, a, h] = await Promise.all([
        getAdminStats(),
        getAdminUsers(),
        getAdminActivity(),
        getAdminHealth(),
      ]);
      setStats(s);
      setUsers(u);
      setActivity(a);
      setHealth(h);
    } catch (err) {
      setError(err?.message || t('states.errorDescription'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (isAdmin || USE_PROTOTYPE_DATA) {
      loadAdminData();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadAdminData]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleToggleStatus = async (student) => {
    setBusyId(student.id);
    try {
      const updated = await updateStudentStatus(student.id, !student.enabled);
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      toast.success(t('admin.studentUpdated'));
    } catch (err) {
      toast.error(err?.message || t('states.errorDescription'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteStudentAccount(deleteTarget.id);
      setUsers((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      toast.info(t('admin.studentDeleted'));
      setDeleteTarget(null);
      loadAdminData();
    } catch (err) {
      toast.error(err?.message || t('states.errorDescription'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('admin.pageTitle')}
          subtitle={t('admin.pageSubtitle')}
          actions={
            <Button variant="secondary" size="sm" leftIcon={RefreshCw} onClick={loadAdminData}>
              {t('admin.refreshBtn')}
            </Button>
          }
        />

        {!isAdmin && !USE_PROTOTYPE_DATA ? (
          <EmptyState
            icon={ShieldAlert}
            title={t('admin.restrictedTitle')}
            description={t('admin.restrictedDesc')}
          />
        ) : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-card" />)}
          </div>
        ) : error ? (
          <ErrorState description={error} onRetry={loadAdminData} />
        ) : (
          <>
            {USE_PROTOTYPE_DATA ? (
              <div className="rounded-control border border-primary/20 bg-primary-soft/50 px-4 py-3 text-xs text-ink-secondary">
                {t('admin.liveOnlyNote')}
              </div>
            ) : null}

            {/* KPI Summary */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label={t('admin.statStudents')}
                value={stats?.totalStudents ?? stats?.totalUsers ?? 0}
                icon={Users}
                tone="primary"
              />
              <StatCard label={t('admin.statDocs')} value={stats?.totalDocuments ?? 0} icon={FileText} tone="secondary" />
              <StatCard label={t('admin.statChats')} value={stats?.totalChatSessions ?? 0} icon={MessageSquareText} tone="accent" />
              <StatCard label={t('admin.statQuizzes')} value={stats?.totalQuizAttempts ?? 0} icon={GraduationCap} tone="success" />
            </section>

            {/* Student Account Management Table */}
            <Card padding="lg" className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-semibold text-ink">{t('admin.usersTitle')}</h2>
                <Input
                  placeholder={t('admin.searchStudents')}
                  leftIcon={Search}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  containerClassName="sm:w-72"
                />
              </div>

              {filteredUsers.length === 0 ? (
                <p className="py-4 text-sm text-ink-muted">{t('states.emptyTitle')}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                        <th className="py-2 pr-4">{t('admin.nameColumn')}</th>
                        <th className="py-2 pr-4">{t('admin.emailColumn')}</th>
                        <th className="py-2 pr-4">{t('admin.roleColumn')}</th>
                        <th className="py-2 pr-4">{t('admin.statusColumn')}</th>
                        <th className="py-2 pr-4">{t('admin.docsColumn')}</th>
                        <th className="py-2 text-right">{t('admin.actionsColumn')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredUsers.map((u) => {
                        const rowIsAdmin = u.role === 'ADMIN';
                        const isEnabled = u.enabled !== false;
                        return (
                          <tr key={u.id}>
                            <td className="py-3 pr-4 font-medium text-ink">{u.fullName}</td>
                            <td className="py-3 pr-4 font-mono text-xs text-ink-secondary">{u.email}</td>
                            <td className="py-3 pr-4">
                              <Badge tone={rowIsAdmin ? 'accent' : 'primary'}>{u.role}</Badge>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge tone={isEnabled ? 'success' : 'danger'} dot>
                                {isEnabled ? t('admin.activeBadge') : t('admin.disabledBadge')}
                              </Badge>
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs text-ink-secondary">
                              {u.documentCount ?? 0}
                            </td>
                            <td className="py-3 text-right">
                              {rowIsAdmin ? (
                                <span className="text-xs text-ink-muted">—</span>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    loading={busyId === u.id}
                                    leftIcon={isEnabled ? Ban : CheckCircle2}
                                    onClick={() => handleToggleStatus(u)}
                                  >
                                    {isEnabled ? t('admin.disableBtn') : t('admin.enableBtn')}
                                  </Button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(u)}
                                    disabled={busyId === u.id}
                                    aria-label={t('common.delete')}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {/* Activity Monitor + Service Health */}
            <section className="grid gap-6 lg:grid-cols-12">
              <Card padding="lg" className="space-y-4 lg:col-span-7">
                <h2 className="text-base font-semibold text-ink">{t('admin.activityTitle')}</h2>
                {activity.length === 0 ? (
                  <p className="text-sm text-ink-muted">{t('admin.noActivity')}</p>
                ) : (
                  <div className="divide-y divide-line rounded-card border border-line">
                    {activity.map((event) => (
                      <div key={event.id} className="flex items-start justify-between gap-3 p-3.5 text-xs">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-medium text-ink">{event.detail}</p>
                          <p className="truncate font-mono text-ink-muted">{event.actor}</p>
                        </div>
                        <span className="shrink-0 text-ink-muted">
                          {formatShortDate(event.timestamp, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="space-y-4 lg:col-span-5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <h2 className="text-base font-semibold text-ink">{t('admin.healthTitle')}</h2>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-control border border-line bg-canvas/70 px-4 py-3 text-sm">
                    <span className="font-medium text-ink">Spring Boot Backend</span>
                    <Badge tone={health?.backend?.status === 'ok' ? 'success' : 'warning'} dot>
                      {health?.backend?.status || 'unknown'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-control border border-line bg-canvas/70 px-4 py-3 text-sm">
                    <span className="font-medium text-ink">FastAPI AI Service</span>
                    <Badge tone={health?.aiService?.status === 'ok' ? 'success' : 'warning'} dot>
                      {health?.aiService?.status || 'unknown'}
                    </Badge>
                  </div>
                </div>
              </Card>
            </section>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t('admin.deleteStudentTitle')}
        description={
          deleteTarget
            ? `${deleteTarget.email} — ${t('admin.deleteStudentBody')}`
            : t('admin.deleteStudentBody')
        }
        loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
      />
    </DashboardLayout>
  );
}
