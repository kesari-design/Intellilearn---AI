import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import { PrototypeBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { getLandingWeeklyMetrics } from '../../services/analyticsService';

export function AnalyticsPreview() {
  const { t, lang } = useLanguage();
  const { resolvedTheme } = useTheme();

  const [chartColors, setChartColors] = useState({
    grid: '',
    tick: '',
    primary: '',
    secondary: '',
    tooltipBg: '',
    tooltipText: '',
  });

  useEffect(() => {
    const readTokens = () => {
      const styles = getComputedStyle(document.documentElement);
      const read = (name) => styles.getPropertyValue(name).trim();
      setChartColors({
        grid: read('--color-border-subtle'),
        tick: read('--color-text-muted'),
        primary: read('--color-primary'),
        secondary: read('--color-secondary'),
        tooltipBg: read('--color-bg-surface'),
        tooltipText: read('--color-text-primary'),
      });
    };
    const frame = window.requestAnimationFrame(readTokens);
    return () => window.cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  return (
    <section id="analytics" className="border-t border-line py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <Badge tone="secondary">{t('landing.analyticsEyebrow')}</Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
              {t('landing.analyticsTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
              {t('landing.analyticsSubtitle')}
            </p>
            <div className="grid grid-cols-3 gap-3 pt-2">
              <Card padding="sm">
                <p className="font-display text-xl font-bold text-ink">17.5h</p>
                <p className="text-xs text-ink-muted">{t('landing.analyticsStat1Label')}</p>
              </Card>
              <Card padding="sm">
                <p className="font-display text-xl font-bold text-ink">83%</p>
                <p className="text-xs text-ink-muted">{t('landing.analyticsStat2Label')}</p>
              </Card>
              <Card padding="sm">
                <p className="font-display text-xl font-bold text-ink">12d</p>
                <p className="text-xs text-ink-muted">{t('landing.analyticsStat3Label')}</p>
              </Card>
            </div>
          </div>

          <Card padding="lg" className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-ink">
                  {t('landing.analyticsChartTitle')}
                </h3>
                <p className="text-xs text-ink-muted">
                  {t('landing.analyticsChartSubtitle')}
                </p>
              </div>
              <PrototypeBadge />
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={getLandingWeeklyMetrics().map((row) => ({
                    label: lang === 'te' ? row.dayTe : row.day,
                    hours: row.hours,
                    score: row.score,
                  }))}
                  margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: chartColors.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fill: chartColors.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} hide />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      border: `1px solid ${chartColors.grid}`,
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: chartColors.tooltipText,
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="hours"
                    name={t('landing.analyticsSeriesHours')}
                    fill={chartColors.primary}
                    radius={[6, 6, 0, 0]}
                    barSize={18}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="score"
                    name={t('landing.analyticsSeriesScore')}
                    fill={chartColors.secondary}
                    radius={[6, 6, 0, 0]}
                    barSize={18}
                    opacity={0.75}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Bottom CTA Panel */}
        <div className="relative overflow-hidden rounded-panel border border-line bg-surface p-8 text-center shadow-card sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl space-y-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t('landing.ctaBannerTitle')}
            </h2>
            <p className="text-sm text-ink-secondary sm:text-base">
              {t('landing.ctaBannerSubtitle')}
            </p>
            <div className="pt-2">
              <Link to="/register">
                <Button variant="gradient" size="lg" rightIcon={ArrowRight}>
                  {t('landing.ctaPrimary')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
