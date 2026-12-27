import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

export function WeeklyProgressChart({ data = [] }) {
  const { t, lang } = useLanguage();
  const { resolvedTheme } = useTheme();

  const [palette, setPalette] = useState({
    grid: '',
    tick: '',
    primary: '',
    secondary: '',
    surface: '',
    text: '',
  });

  useEffect(() => {
    const readTokens = () => {
      const styles = getComputedStyle(document.documentElement);
      const get = (name) => styles.getPropertyValue(name).trim();
      setPalette({
        grid: get('--color-border-subtle'),
        tick: get('--color-text-muted'),
        primary: get('--color-primary'),
        secondary: get('--color-secondary'),
        surface: get('--color-bg-surface'),
        text: get('--color-text-primary'),
      });
    };
    const frame = window.requestAnimationFrame(readTokens);
    return () => window.cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  const chartData = data.map((row) => ({
    label: lang === 'te' ? row.dayTe : row.day,
    hours: row.hours,
    accuracy: row.accuracy,
  }));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="weeklyHoursGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={palette.primary} stopOpacity={0.28} />
              <stop offset="95%" stopColor={palette.primary} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="weeklyAccGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={palette.secondary} stopOpacity={0.18} />
              <stop offset="95%" stopColor={palette.secondary} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: palette.tick, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="hours"
            tick={{ fill: palette.tick, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis yAxisId="accuracy" orientation="right" domain={[0, 100]} hide />
          <Tooltip
            contentStyle={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.grid}`,
              borderRadius: '12px',
              fontSize: '12px',
              color: palette.text,
            }}
          />
          <Area
            yAxisId="hours"
            type="monotone"
            dataKey="hours"
            name={t('dashboard.seriesHours')}
            stroke={palette.primary}
            strokeWidth={2.2}
            fill="url(#weeklyHoursGrad)"
          />
          <Area
            yAxisId="accuracy"
            type="monotone"
            dataKey="accuracy"
            name={t('dashboard.seriesAccuracy')}
            stroke={palette.secondary}
            strokeWidth={2}
            strokeDasharray="4 4"
            fill="url(#weeklyAccGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
