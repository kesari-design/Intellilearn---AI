import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, RotateCcw, Settings2, Target, XCircle } from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import { StatCard } from '../common/StatCard';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { formatTimer } from '../../utils/formatters';
import { cn } from '../../utils/classNames';

function isAnswerCorrect(question, userValue) {
  const clean = String(userValue || '').trim().toLowerCase();
  if (!clean) return false;
  if (question.type === 'blank') {
    const accepted = (question.acceptedAnswers || [question.answer]).map((a) =>
      String(a).trim().toLowerCase()
    );
    return accepted.includes(clean);
  }
  return clean === String(question.answer).trim().toLowerCase();
}

export function QuizResultsPanel({ questions, answers, timeSpentSeconds, onRetake, onNewSetup }) {
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();

  const [palette, setPalette] = useState({ grid: '', tick: '', primary: '', surface: '', text: '' });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const styles = getComputedStyle(document.documentElement);
      const get = (n) => styles.getPropertyValue(n).trim();
      setPalette({
        grid: get('--color-border-subtle'),
        tick: get('--color-text-muted'),
        primary: get('--color-primary'),
        surface: get('--color-bg-surface'),
        text: get('--color-text-primary'),
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  const analysis = useMemo(() => {
    let correct = 0;
    let skipped = 0;
    const byType = {
      mcq: { label: 'MCQ', correct: 0, total: 0 },
      tf: { label: t('quiz.trueOption') + '/' + t('quiz.falseOption'), correct: 0, total: 0 },
      blank: { label: t('quiz.typeBlank'), correct: 0, total: 0 },
    };

    const details = questions.map((q) => {
      const userAnswer = answers[q.id] || '';
      const hasAnswer = Boolean(String(userAnswer).trim());
      const ok = isAnswerCorrect(q, userAnswer);
      if (!hasAnswer) skipped += 1;
      else if (ok) correct += 1;

      if (byType[q.type]) {
        byType[q.type].total += 1;
        if (ok) byType[q.type].correct += 1;
      }
      return { question: q, userAnswer, hasAnswer, ok };
    });

    const total = questions.length;
    const incorrect = total - correct - skipped;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

    const chartData = Object.values(byType)
      .filter((entry) => entry.total > 0)
      .map((entry) => ({
        name: entry.label,
        accuracy: Math.round((entry.correct / entry.total) * 100),
      }));

    return { correct, incorrect, skipped, total, pct, details, chartData };
  }, [questions, answers, t]);

  return (
    <div className="space-y-6 animate-fade-up">
      <Card padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Badge tone={analysis.pct >= 70 ? 'success' : 'warning'}>
            {analysis.pct >= 70 ? t('quiz.passedMsg') : t('quiz.reviewMsg')}
          </Badge>
          <h2 className="font-display text-2xl font-bold text-ink">{t('quiz.resultsTitle')}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" leftIcon={Settings2} onClick={onNewSetup}>
            {t('quiz.newSetup')}
          </Button>
          <Button variant="primary" leftIcon={RotateCcw} onClick={onRetake}>
            {t('quiz.retakeQuiz')}
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('quiz.scoreLabel')} value={`${analysis.pct}%`} icon={Target} tone="primary" />
        <StatCard label={t('quiz.correctLabel')} value={analysis.correct} icon={CheckCircle2} tone="success" />
        <StatCard label={t('quiz.incorrectLabel')} value={analysis.incorrect} icon={XCircle} tone="accent" />
        <StatCard label={t('quiz.timeSpentLabel')} value={formatTimer(timeSpentSeconds)} icon={Clock} tone="secondary" />
      </div>

      {/* Accuracy by Question Type Chart */}
      {analysis.chartData.length > 0 ? (
        <Card padding="lg" className="space-y-4">
          <h3 className="text-base font-semibold text-ink">{t('quiz.chartTitle')}</h3>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: palette.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: palette.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.grid}`,
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: palette.text,
                  }}
                />
                <Bar dataKey="accuracy" name="%" fill={palette.primary} radius={[8, 8, 0, 0]} barSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : null}

      {/* Detailed Explanations */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-ink">{t('quiz.reviewTitle')}</h3>
        <div className="space-y-3">
          {analysis.details.map(({ question, userAnswer, hasAnswer, ok }, idx) => (
            <Card
              key={question.id}
              className={cn(
                'space-y-3 border-l-4',
                ok ? 'border-l-success' : 'border-l-danger'
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  <span className="mr-2 font-mono text-xs text-ink-muted">Q{idx + 1}.</span>
                  {question.question}
                </p>
                <Badge tone={ok ? 'success' : 'danger'}>
                  {ok ? t('quiz.correctLabel') : hasAnswer ? t('quiz.incorrectLabel') : t('quiz.skippedLabel')}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
                <span className="text-ink-secondary">
                  {t('quiz.yourAnswer')}:{' '}
                  <strong className={ok ? 'text-success' : 'text-danger'}>
                    {hasAnswer ? userAnswer : t('quiz.notAnswered')}
                  </strong>
                </span>
                {!ok ? (
                  <span className="text-ink-secondary">
                    {t('quiz.correctAnswer')}:{' '}
                    <strong className="text-success">{question.answer}</strong>
                  </span>
                ) : null}
                <span className="font-mono text-ink-muted">
                  {question.docTitle} · p. {question.page}
                </span>
              </div>

              <p className="rounded-control bg-subtle/60 px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
                <strong className="text-ink">{t('quiz.explanation')}:</strong> {question.explanation}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
