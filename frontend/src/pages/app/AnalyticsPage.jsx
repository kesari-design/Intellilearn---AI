import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, Clock, Flame, Target, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, Skeleton } from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { StatCard } from '../../components/common/StatCard';
import { WeeklyProgressChart } from '../../components/charts/WeeklyProgressChart';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { getFullAnalytics } from '../../services/analyticsService';
import { cn } from '../../utils/classNames';

export default function AnalyticsPage() {
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [palette, setPalette] = useState({
    grid: '',
    tick: '',
    primary: '',
    secondary: '',
    accent: '',
    success: '',
    surface: '',
    text: '',
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const s = getComputedStyle(document.documentElement);
      const get = (k) => s.getPropertyValue(k).trim();
      setPalette({
        grid: get('--color-border-subtle'),
        tick: get('--color-text-muted'),
        primary: get('--color-primary'),
        secondary: get('--color-secondary'),
        accent: get('--color-accent'),
        success: get('--color-success'),
        surface: get('--color-bg-surface'),
        text: get('--color-text-primary'),
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  useEffect(() => {
    getFullAnalytics()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const pieColors = [palette.primary, palette.secondary, palette.accent, palette.success];

  const heatClasses = [
    'bg-subtle',
    'bg-primary/20',
    'bg-primary/40',
    'bg-primary/65',
    'bg-primary',
  ];

  const tooltipStyle = {
    backgroundColor: palette.surface,
    border: `1px solid ${palette.grid}`,
    borderRadius: '12px',
    fontSize: '12px',
    color: palette.text,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('analytics.pageTitle')}
          subtitle={t('analytics.pageSubtitle')}
        />

        {loading || !data ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-28 rounded-card" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-card" />
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label={t('analytics.statFocus')}
                value={`${data.totalFocusHours30d}h`}
                icon={Clock}
                tone="primary"
              />
              <StatCard
                label={t('analytics.statAvgQuiz')}
                value={`${data.avgQuizScore}%`}
                icon={Target}
                tone="secondary"
              />
              <StatCard
                label={t('analytics.statBestStreak')}
                value={`${data.longestStreak} ${t('dashboard.days')}`}
                icon={Flame}
                tone="success"
              />
              <StatCard
                label={t('analytics.statTopicsMastered')}
                value={data.topicsMastered}
                icon={CheckCircle2}
                tone="accent"
              />
            </section>

            {/* Row 1: Weekly Progress + Quiz Trend */}
            <section className="grid gap-6 lg:grid-cols-2">
              <Card padding="lg" className="space-y-4">
                <h2 className="text-base font-semibold text-ink">
                  {t('analytics.chartWeeklyTitle')}
                </h2>
                <WeeklyProgressChart data={data.weeklyProgress} />
              </Card>

              <Card padding="lg" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-ink">
                    {t('analytics.chartTrendTitle')}
                  </h2>
                  <Badge tone="success" icon={TrendingUp}>+24%</Badge>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.quizScoreTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                      <XAxis dataKey="attempt" tick={{ fill: palette.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[50, 100]} tick={{ fill: palette.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line
                        type="monotone"
                        dataKey="score"
                        name="%"
                        stroke={palette.secondary}
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: palette.secondary }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </section>

            {/* Row 2: Topic Mastery Bar + Subject Distribution Donut */}
            <section className="grid gap-6 lg:grid-cols-12">
              <Card padding="lg" className="space-y-4 lg:col-span-7">
                <h2 className="text-base font-semibold text-ink">
                  {t('analytics.chartMasteryTitle')}
                </h2>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topicMastery} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                      <XAxis dataKey="topic" tick={{ fill: palette.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: palette.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="score" name="%" fill={palette.primary} radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card padding="lg" className="space-y-4 lg:col-span-5">
                <h2 className="text-base font-semibold text-ink">
                  {t('analytics.chartSubjectTitle')}
                </h2>
                <div className="h-[190px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.subjectDistribution}
                        dataKey="hours"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {data.subjectDistribution.map((entry, idx) => (
                          <Cell key={entry.name} fill={pieColors[idx % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {data.subjectDistribution.map((entry, idx) => (
                    <div key={entry.name} className="flex items-center justify-between gap-2 rounded-md bg-subtle/50 px-2.5 py-1.5">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: pieColors[idx % pieColors.length] }}
                        />
                        <span className="truncate text-ink-secondary">{entry.name}</span>
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-ink">
                        {entry.hours}{t('analytics.hoursUnit')}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </section>

            {/* Strong vs Weak Topics + 28-Day Streak Heatmap */}
            <section className="grid gap-6 lg:grid-cols-12">
              <Card padding="lg" className="space-y-3 lg:col-span-4">
                <h2 className="text-base font-semibold text-ink">{t('analytics.strongTopicsTitle')}</h2>
                {data.strongTopics.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 rounded-control border border-line bg-canvas/70 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                      <p className="truncate text-xs text-ink-muted">{item.doc}</p>
                    </div>
                    <Badge tone="success">{item.score}%</Badge>
                  </div>
                ))}
              </Card>

              <Card padding="lg" className="space-y-3 lg:col-span-4">
                <h2 className="text-base font-semibold text-ink">{t('analytics.weakTopicsTitle')}</h2>
                {data.weakTopics.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 rounded-control border border-line bg-canvas/70 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                      <p className="truncate text-xs text-ink-muted">{item.doc} · {item.score}%</p>
                    </div>
                    <Link to={item.route}>
                      <Button variant="soft" size="sm" rightIcon={ArrowRight}>
                        {t('analytics.practiceWeakBtn')}
                      </Button>
                    </Link>
                  </div>
                ))}
              </Card>

              <Card padding="lg" className="flex flex-col justify-between gap-4 lg:col-span-4">
                <h2 className="text-base font-semibold text-ink">{t('analytics.streakTitle')}</h2>
                <div className="grid grid-cols-7 gap-2">
                  {data.heatmap.map((level, idx) => (
                    <span
                      key={idx}
                      title={`Day ${idx + 1} · Level ${level}`}
                      className={cn(
                        'aspect-square w-full rounded-[6px] transition-smooth',
                        heatClasses[level] || heatClasses[0]
                      )}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-end gap-1.5 text-[11px] text-ink-muted">
                  <span>{t('analytics.less')}</span>
                  {heatClasses.map((cls, i) => (
                    <span key={i} className={cn('h-3 w-3 rounded-[3px]', cls)} />
                  ))}
                  <span>{t('analytics.more')}</span>
                </div>
              </Card>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
