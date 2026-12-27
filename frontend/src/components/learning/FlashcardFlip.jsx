import { RotateCw } from 'lucide-react';
import { Badge } from '../ui';
import { StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function FlashcardFlip({ card, flipped, onFlip }) {
  const { t } = useLanguage();

  if (!card) return null;

  return (
    <div
      className="mx-auto w-full max-w-2xl"
      style={{ perspective: '1200px' }}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onFlip?.();
          }
        }}
        aria-label={flipped ? t('flashcards.cardBack') : t('flashcards.cardFront')}
        className={cn(
          'relative min-h-[300px] w-full cursor-pointer rounded-panel transition-transform duration-500 preserve-3d focus-visible:outline-primary sm:min-h-[320px]',
          flipped && 'rotate-y-180'
        )}
      >
        {/* Front Face */}
        <div className="absolute inset-0 flex flex-col justify-between rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8 backface-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="primary">{t('flashcards.cardFront')}</Badge>
              <Badge tone="neutral">{card.chapter}</Badge>
            </div>
            <StatusBadge status={card.difficulty} />
          </div>

          <div className="my-6 text-center">
            <p className="font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
              {card.front}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="truncate max-w-[60%]">{card.docTitle}</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-primary">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('flashcards.clickToFlip')}
            </span>
          </div>
        </div>

        {/* Back Face */}
        <div className="absolute inset-0 flex flex-col justify-between rounded-panel border border-primary/35 bg-surface p-6 shadow-card-hover sm:p-8 backface-hidden rotate-y-180">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="success">{t('flashcards.cardBack')}</Badge>
            {card.learned ? <StatusBadge status="learned" /> : <StatusBadge status="needsReview" />}
          </div>

          <div className="my-6 text-center">
            <p className="text-base leading-relaxed text-ink sm:text-lg">
              {card.back}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="truncate max-w-[60%]">{card.docTitle} · {card.chapter}</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-primary">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('flashcards.cardFront')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
