import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ProgressBar,
  Skeleton,
  ToggleSwitch,
} from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { StatCard } from '../../components/common/StatCard';
import { FlashcardFlip } from '../../components/learning/FlashcardFlip';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  generateFlashcards,
  listFlashcards,
  resetPrototypeFlashcards,
  updateFlashcard,
} from '../../services/learningService';
import { listDocuments } from '../../services/documentService';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';
import { cn } from '../../utils/classNames';

export default function FlashcardsPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [cards, setCards] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [genDocId, setGenDocId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [docFilter, setDocFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [revisionMode, setRevisionMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const items = await listFlashcards();
      setCards(items);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCards();
    listDocuments()
      .then((docs) => {
        const ready = docs.filter((d) => d.status === 'ready');
        setDocuments(ready);
        if (ready[0]) setGenDocId(String(ready[0].id));
      })
      .catch(() => {});
  }, [loadCards]);

  const handleGenerateAi = async () => {
    if (!genDocId) {
      toast.info(t('flashcards.selectPdfToGenerate'));
      return;
    }
    setGenerating(true);
    toast.info(t('flashcards.generatingAi'));
    try {
      const created = await generateFlashcards({
        documentId: genDocId,
        count: 5,
        language: lang,
      });
      if (!created || created.length === 0) {
        toast.error(t('flashcards.generateEmpty'));
      } else {
        setCards((prev) => (USE_PROTOTYPE_DATA ? created : [...created, ...prev]));
        setDocFilter('all');
        setCurrentIndex(0);
        setFlipped(false);
        toast.success(`${created.length} ${t('flashcards.generateSuccess')}`);
      }
    } catch (err) {
      toast.error(err?.message || t('states.errorDescription'));
    } finally {
      setGenerating(false);
    }
  };

  const decks = useMemo(() => {
    const map = new Map();
    cards.forEach((c) => {
      if (!map.has(c.documentId)) map.set(c.documentId, c.docTitle);
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [cards]);

  const stats = useMemo(() => {
    const total = cards.length;
    const learned = cards.filter((c) => c.learned).length;
    const review = total - learned;
    const mastery = total > 0 ? Math.round((learned / total) * 100) : 0;
    return { total, learned, review, mastery };
  }, [cards]);

  const visibleCards = useMemo(() => {
    return cards.filter((c) => {
      if (docFilter !== 'all' && String(c.documentId) !== String(docFilter)) return false;
      if (difficultyFilter !== 'all' && c.difficulty !== difficultyFilter) return false;
      if (revisionMode && c.learned) return false;
      return true;
    });
  }, [cards, docFilter, difficultyFilter, revisionMode]);

  useEffect(() => {
    if (currentIndex >= visibleCards.length) {
      setCurrentIndex(0);
      setFlipped(false);
    }
  }, [visibleCards.length, currentIndex]);

  const currentCard = visibleCards[currentIndex] || null;

  const goPrev = useCallback(() => {
    if (visibleCards.length === 0) return;
    setFlipped(false);
    setCurrentIndex((prev) => (prev === 0 ? visibleCards.length - 1 : prev - 1));
  }, [visibleCards.length]);

  const goNext = useCallback(() => {
    if (visibleCards.length === 0) return;
    setFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % visibleCards.length);
  }, [visibleCards.length]);

  // Keyboard shortcuts: Left / Right arrows & Space
  useEffect(() => {
    const onKeyDown = (event) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return;
      if (event.key === 'ArrowLeft') goPrev();
      else if (event.key === 'ArrowRight') goNext();
      else if (event.key === ' ' && currentCard) {
        event.preventDefault();
        setFlipped((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrev, goNext, currentCard]);

  const handleToggleLearned = async () => {
    if (!currentCard) return;
    const nextLearned = !currentCard.learned;
    setCards((prev) =>
      prev.map((c) => (c.id === currentCard.id ? { ...c, learned: nextLearned } : c))
    );
    await updateFlashcard(currentCard.id, { learned: nextLearned });
  };

  const handleSetDifficulty = async (level) => {
    if (!currentCard) return;
    setCards((prev) =>
      prev.map((c) => (c.id === currentCard.id ? { ...c, difficulty: level } : c))
    );
    await updateFlashcard(currentCard.id, { difficulty: level });
  };

  const handleShuffle = () => {
    setCards((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setCurrentIndex(0);
    setFlipped(false);
  };

  const handleReset = () => {
    const restored = resetPrototypeFlashcards();
    setCards(restored);
    setCurrentIndex(0);
    setFlipped(false);
    toast.info(t('flashcards.progressResetMsg'));
  };

  const difficultyButtons = [
    { value: 'easy', label: t('status.easy'), activeClass: 'bg-success-soft text-success border-success/30' },
    { value: 'medium', label: t('status.medium'), activeClass: 'bg-warning-soft text-warning border-warning/30' },
    { value: 'hard', label: t('status.hard'), activeClass: 'bg-danger-soft text-danger border-danger/30' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('flashcards.pageTitle')}
          subtitle={t('flashcards.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {documents.length > 0 ? (
                <>
                  <select
                    value={genDocId}
                    onChange={(e) => setGenDocId(e.target.value)}
                    aria-label={t('flashcards.selectPdfToGenerate')}
                    className="h-9 max-w-[200px] rounded-control border border-line bg-surface px-2.5 text-xs font-medium text-ink focus:border-primary focus:outline-none"
                  >
                    {documents.map((d) => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))}
                  </select>
                  <Button
                    variant="gradient"
                    size="sm"
                    leftIcon={Sparkles}
                    loading={generating}
                    onClick={handleGenerateAi}
                  >
                    {t('flashcards.generateAiBtn')}
                  </Button>
                </>
              ) : null}
              <Button variant="secondary" size="sm" leftIcon={Shuffle} onClick={handleShuffle}>
                {t('flashcards.shuffle')}
              </Button>
              {USE_PROTOTYPE_DATA ? (
                <Button variant="ghost" size="sm" leftIcon={RotateCcw} onClick={handleReset}>
                  {t('flashcards.resetProgress')}
                </Button>
              ) : null}
            </div>
          }
        />

        {/* KPI Strip */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label={t('flashcards.statTotal')} value={stats.total} icon={Layers} tone="primary" />
          <StatCard label={t('flashcards.statLearned')} value={stats.learned} icon={CheckCircle2} tone="success" />
          <StatCard label={t('flashcards.statReview')} value={stats.review} icon={Sparkles} tone="secondary" />
          <StatCard label={t('flashcards.statMastery')} value={`${stats.mastery}%`} icon={Target} tone="accent" />
        </section>

        {/* Deck & Revision Filters */}
        <Card className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={docFilter}
              onChange={(e) => {
                setDocFilter(e.target.value);
                setCurrentIndex(0);
                setFlipped(false);
              }}
              aria-label={t('flashcards.allDecks')}
              className="h-9 rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="all">{t('flashcards.allDecks')}</option>
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'easy', 'medium', 'hard'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    setDifficultyFilter(level);
                    setCurrentIndex(0);
                    setFlipped(false);
                  }}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-smooth',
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

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-semibold text-ink">{t('flashcards.revisionMode')}</p>
              <p className="text-[11px] text-ink-muted">{t('flashcards.revisionModeHint')}</p>
            </div>
            <ToggleSwitch
              checked={revisionMode}
              onChange={(next) => {
                setRevisionMode(next);
                setCurrentIndex(0);
                setFlipped(false);
              }}
              label={t('flashcards.revisionMode')}
            />
          </div>
        </Card>

        {loading ? (
          <Skeleton className="mx-auto h-[320px] max-w-2xl rounded-panel" />
        ) : error ? (
          <ErrorState onRetry={loadCards} />
        ) : visibleCards.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title={t('flashcards.emptyDeckTitle')}
            description={t('flashcards.emptyDeckDesc')}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {documents.length > 0 ? (
                  <Button
                    variant="gradient"
                    size="sm"
                    leftIcon={Sparkles}
                    loading={generating}
                    onClick={handleGenerateAi}
                  >
                    {t('flashcards.generateAiBtn')}
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setRevisionMode(false);
                    setDifficultyFilter('all');
                    setDocFilter('all');
                  }}
                >
                  {t('flashcards.showAllCards')}
                </Button>
              </div>
            }
          />
        ) : (
          <div className="space-y-6">
            {/* Interactive 3D Card */}
            <FlashcardFlip
              card={currentCard}
              flipped={flipped}
              onFlip={() => setFlipped((prev) => !prev)}
            />

            {/* Controls Row */}
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button variant="secondary" leftIcon={ChevronLeft} onClick={goPrev}>
                  {t('common.previous')}
                </Button>

                <span className="font-mono text-sm font-semibold text-ink-secondary">
                  {currentIndex + 1} / {visibleCards.length}
                </span>

                <Button variant="secondary" rightIcon={ChevronRight} onClick={goNext}>
                  {t('common.next')}
                </Button>
              </div>

              <Card padding="sm" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink-muted">
                    {t('flashcards.difficultyLabel')}:
                  </span>
                  {difficultyButtons.map((btn) => (
                    <button
                      key={btn.value}
                      type="button"
                      onClick={() => handleSetDifficulty(btn.value)}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-xs font-medium transition-smooth',
                        currentCard.difficulty === btn.value
                          ? btn.activeClass
                          : 'border-line bg-surface text-ink-secondary hover:text-ink'
                      )}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <Button
                  variant={currentCard.learned ? 'soft' : 'primary'}
                  size="sm"
                  leftIcon={CheckCircle2}
                  onClick={handleToggleLearned}
                >
                  {currentCard.learned ? t('flashcards.markedLearned') : t('flashcards.markLearned')}
                </Button>
              </Card>

              <ProgressBar
                value={stats.mastery}
                label={`${t('flashcards.progressLabel')} (${stats.learned} ${t('flashcards.learnedCount')} · ${stats.review} ${t('flashcards.needsReviewCount')})`}
                showValue
                tone="success"
              />
              <p className="text-center text-xs text-ink-muted">
                {t('flashcards.keyboardHint')}
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
