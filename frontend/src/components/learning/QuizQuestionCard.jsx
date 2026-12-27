import { Badge, Card, Input } from '../ui';
import { StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function QuizQuestionCard({ question, value = '', onChange }) {
  const { t } = useLanguage();

  if (!question) return null;

  const typeLabel =
    question.type === 'mcq'
      ? t('quiz.typeMcq')
      : question.type === 'tf'
        ? t('quiz.typeTf')
        : t('quiz.typeBlank');

  return (
    <Card padding="lg" className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">{typeLabel}</Badge>
          <Badge tone="neutral">{question.docTitle} · p. {question.page}</Badge>
        </div>
        <StatusBadge status={question.difficulty} />
      </div>

      <h2 className="font-display text-lg font-bold leading-snug text-ink sm:text-xl">
        {question.question}
      </h2>

      {question.type === 'mcq' ? (
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
          {question.options.map((opt, idx) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(opt)}
                className={cn(
                  'flex items-center gap-3 rounded-card border px-4 py-3.5 text-left text-sm font-medium transition-smooth',
                  selected
                    ? 'border-primary bg-primary-soft text-primary shadow-sm'
                    : 'border-line bg-canvas/60 text-ink hover:border-line-strong hover:bg-subtle/60'
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold',
                    selected
                      ? 'border-primary bg-primary text-white'
                      : 'border-line-strong bg-surface text-ink-muted'
                  )}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {question.type === 'tf' ? (
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
          {[
            { value: 'True', label: t('quiz.trueOption') },
            { value: 'False', label: t('quiz.falseOption') },
          ].map((opt) => {
            const selected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(opt.value)}
                className={cn(
                  'rounded-card border px-5 py-4 text-center text-sm font-semibold transition-smooth',
                  selected
                    ? 'border-primary bg-primary-soft text-primary shadow-sm'
                    : 'border-line bg-canvas/60 text-ink hover:border-line-strong hover:bg-subtle/60'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {question.type === 'blank' ? (
        <div className="max-w-md">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={t('quiz.blankPlaceholder')}
            aria-label={t('quiz.blankPlaceholder')}
          />
        </div>
      ) : null}
    </Card>
  );
}
