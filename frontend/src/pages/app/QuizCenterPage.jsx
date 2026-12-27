import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Play,
  Send,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  Skeleton,
} from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { QuizQuestionCard } from '../../components/learning/QuizQuestionCard';
import { QuizResultsPanel } from '../../components/learning/QuizResultsPanel';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useTimer } from '../../hooks/useTimer';
import { listDocuments } from '../../services/documentService';
import {
  generateQuizQuestions,
  listQuizQuestions,
  recordQuizAttempt,
} from '../../services/learningService';
import { formatTimer } from '../../utils/formatters';
import { cn } from '../../utils/classNames';

export default function QuizCenterPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [docFilter, setDocFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [durationMin, setDurationMin] = useState(5);
  const [generating, setGenerating] = useState(false);

  const [availableQuestions, setAvailableQuestions] = useState([]);
  const [loadingCount, setLoadingCount] = useState(true);

  // Quiz session states: 'setup' | 'active' | 'results'
  const [phase, setPhase] = useState('setup');
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeSpent, setTimeSpent] = useState(0);

  const timer = useTimer(durationMin * 60);

  useEffect(() => {
    listDocuments()
      .then((docs) => setDocuments(docs.filter((d) => d.status === 'ready')))
      .catch(() => {});
  }, []);

  const refreshPool = useCallback(async () => {
    setLoadingCount(true);
    try {
      const pool = await listQuizQuestions({
        documentId: docFilter,
        difficulty: difficultyFilter,
        type: typeFilter,
      });
      setAvailableQuestions(pool);
    } finally {
      setLoadingCount(false);
    }
  }, [docFilter, difficultyFilter, typeFilter]);

  useEffect(() => {
    refreshPool();
  }, [refreshPool]);

  const finishQuiz = useCallback(
    (questionsArg, answersArg, elapsedSec) => {
      timer.stop();
      setTimeSpent(elapsedSec);
      setPhase('results');

      const correctCount = questionsArg.filter((q) => {
        const val = String(answersArg[q.id] || '').trim().toLowerCase();
        if (!val) return false;
        if (q.type === 'blank') {
          return (q.acceptedAnswers || [q.answer]).map((a) => a.toLowerCase()).includes(val);
        }
        return val === String(q.answer).toLowerCase();
      }).length;

      recordQuizAttempt({
        id: `attempt-${Date.now()}`,
        scorePct: Math.round((correctCount / Math.max(1, questionsArg.length)) * 100),
        total: questionsArg.length,
        correct: correctCount,
        completedAt: new Date().toISOString(),
      });
    },
    [timer]
  );

  const handleGenerateQuiz = async () => {
    const targetDocId = docFilter !== 'all' ? docFilter : documents[0]?.id;
    if (!targetDocId) {
      toast.info(t('quiz.selectDocToGenerate'));
      return;
    }
    setGenerating(true);
    toast.info(t('quiz.generatingAi'));
    try {
      const created = await generateQuizQuestions({
        documentId: targetDocId,
        count: 5,
        difficulty: difficultyFilter === 'all' ? 'mixed' : difficultyFilter,
        language: lang,
      });
      if (!created || created.length === 0) {
        toast.error(t('quiz.generateEmpty'));
      } else {
        toast.success(`${created.length} ${t('quiz.generateSuccess')}`);
        await refreshPool();
      }
    } catch (err) {
      toast.error(err?.message || t('states.errorDescription'));
    } finally {
      setGenerating(false);
    }
  };

  const handleStart = () => {
    if (availableQuestions.length === 0) return;
    const totalSec = durationMin * 60;
    setSessionQuestions(availableQuestions);
    setCurrentIndex(0);
    setAnswers({});
    setTimeSpent(0);
    setPhase('active');
    timer.start(totalSec, () => {
      toast.info(t('quiz.timeUp'));
      finishQuiz(availableQuestions, {}, totalSec);
    });
  };

  const handleSubmit = () => {
    const elapsed = Math.max(1, durationMin * 60 - timer.secondsLeft);
    finishQuiz(sessionQuestions, answers, elapsed);
  };

  const handleRetake = () => {
    const totalSec = durationMin * 60;
    setCurrentIndex(0);
    setAnswers({});
    setTimeSpent(0);
    setPhase('active');
    timer.start(totalSec, () => {
      toast.info(t('quiz.timeUp'));
      finishQuiz(sessionQuestions, {}, totalSec);
    });
  };

  const answeredCount = sessionQuestions.filter((q) => Boolean(String(answers[q.id] || '').trim())).length;
  const currentQuestion = sessionQuestions[currentIndex] || null;
  const lowTime = timer.secondsLeft <= 30 && phase === 'active';

  const selectClass =
    'h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('quiz.pageTitle')}
          subtitle={t('quiz.pageSubtitle')}
          actions={
            phase === 'active' ? (
              <Badge tone={lowTime ? 'danger' : 'primary'} icon={Clock} className="px-3 py-1.5 font-mono text-sm">
                {t('quiz.timeLeft')}: {formatTimer(timer.secondsLeft)}
              </Badge>
            ) : null
          }
        />

        {phase === 'setup' ? (
          <div className="mx-auto max-w-3xl space-y-6">
            <Card padding="lg" className="space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-ink">{t('quiz.setupTitle')}</h2>
                <p className="text-sm text-ink-secondary">{t('quiz.setupSubtitle')}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  <span>{t('quiz.selectDocument')}</span>
                  <select value={docFilter} onChange={(e) => setDocFilter(e.target.value)} className={selectClass}>
                    <option value="all">{t('quiz.allDocuments')}</option>
                    {documents.map((d) => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-sm font-medium text-ink">
                  <span>{t('quiz.typeLabel')}</span>
                  <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectClass}>
                    <option value="all">{t('quiz.typeAll')}</option>
                    <option value="mcq">{t('quiz.typeMcq')}</option>
                    <option value="tf">{t('quiz.typeTf')}</option>
                    <option value="blank">{t('quiz.typeBlank')}</option>
                  </select>
                </label>

                <div className="space-y-1.5">
                  <p className="text-sm font-medium text-ink">{t('quiz.difficultyLabel')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['all', 'easy', 'medium', 'hard'].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficultyFilter(level)}
                        className={cn(
                          'rounded-full border px-3 py-1.5 text-xs font-medium transition-smooth',
                          difficultyFilter === level
                            ? 'border-primary bg-primary text-white'
                            : 'border-line bg-surface text-ink-secondary hover:text-ink'
                        )}
                      >
                        {level === 'all' ? t('common.all') : t(`status.${level}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-sm font-medium text-ink">{t('quiz.durationLabel')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {[3, 5, 10, 15].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setDurationMin(mins)}
                        className={cn(
                          'rounded-full border px-3 py-1.5 text-xs font-semibold transition-smooth',
                          durationMin === mins
                            ? 'border-primary bg-primary text-white'
                            : 'border-line bg-surface text-ink-secondary hover:text-ink'
                        )}
                      >
                        {mins} {t('quiz.minutes')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                {loadingCount ? (
                  <Skeleton className="h-5 w-48" />
                ) : (
                  <p className="text-sm text-ink-secondary">
                    <span className="font-mono font-bold text-primary">
                      {availableQuestions.length}
                    </span>{' '}
                    {t('quiz.availableQuestions')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {documents.length > 0 ? (
                    <Button
                      variant="secondary"
                      size="lg"
                      leftIcon={Sparkles}
                      loading={generating}
                      onClick={handleGenerateQuiz}
                    >
                      {t('quiz.generateAiBtn')}
                    </Button>
                  ) : null}
                  <Button
                    variant="gradient"
                    size="lg"
                    leftIcon={Play}
                    disabled={loadingCount || availableQuestions.length === 0}
                    onClick={handleStart}
                  >
                    {t('quiz.startQuiz')}
                  </Button>
                </div>
              </div>
            </Card>

            {!loadingCount && availableQuestions.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title={t('quiz.noQuestionsTitle')}
                description={t('quiz.noQuestionsDesc')}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setDocFilter('all');
                      setDifficultyFilter('all');
                      setTypeFilter('all');
                    }}
                  >
                    {t('common.reset')}
                  </Button>
                }
              />
            ) : null}
          </div>
        ) : null}

        {phase === 'active' && currentQuestion ? (
          <div className="mx-auto max-w-3xl space-y-5">
            <ProgressBar
              value={((currentIndex + 1) / sessionQuestions.length) * 100}
              label={`${t('quiz.questionOf')} ${currentIndex + 1} ${t('quiz.of')} ${sessionQuestions.length} · ${answeredCount}/${sessionQuestions.length} ${t('quiz.answeredCount')}`}
              showValue
            />

            <QuizQuestionCard
              question={currentQuestion}
              value={answers[currentQuestion.id] || ''}
              onChange={(val) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))
              }
            />

            {/* Question Navigator Dots */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {sessionQuestions.map((q, idx) => {
                const answered = Boolean(String(answers[q.id] || '').trim());
                const active = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`${t('quiz.questionOf')} ${idx + 1}`}
                    className={cn(
                      'h-8 w-8 rounded-full border font-mono text-xs font-semibold transition-smooth',
                      active
                        ? 'border-primary bg-primary text-white shadow-sm'
                        : answered
                          ? 'border-success/40 bg-success-soft text-success'
                          : 'border-line bg-surface text-ink-muted hover:text-ink'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                leftIcon={ChevronLeft}
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              >
                {t('quiz.previousQ')}
              </Button>

              {currentIndex === sessionQuestions.length - 1 ? (
                <Button variant="primary" rightIcon={Send} onClick={handleSubmit}>
                  {t('quiz.submitQuiz')}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  rightIcon={ChevronRight}
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(sessionQuestions.length - 1, prev + 1))
                  }
                >
                  {t('quiz.nextQ')}
                </Button>
              )}
            </div>
          </div>
        ) : null}

        {phase === 'results' ? (
          <QuizResultsPanel
            questions={sessionQuestions}
            answers={answers}
            timeSpentSeconds={timeSpent}
            onRetake={handleRetake}
            onNewSetup={() => setPhase('setup')}
          />
        ) : null}
      </div>
    </DashboardLayout>
  );
}
