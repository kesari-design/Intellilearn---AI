import { Languages } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function LanguageSwitcher({ className }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full border border-line bg-surface p-0.5 shadow-sm',
        className
      )}
      role="group"
      aria-label={t('common.languageSwitcher')}
    >
      <span className="hidden pl-2 pr-1 text-ink-muted sm:inline-flex" aria-hidden="true">
        <Languages className="h-3.5 w-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cn(
          'rounded-full px-2.5 py-1 text-xs font-semibold transition-smooth',
          lang === 'en'
            ? 'bg-primary text-white shadow-sm'
            : 'text-ink-secondary hover:text-ink'
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('te')}
        aria-pressed={lang === 'te'}
        className={cn(
          'rounded-full px-2.5 py-1 text-xs font-semibold transition-smooth',
          lang === 'te'
            ? 'bg-primary text-white shadow-sm'
            : 'text-ink-secondary hover:text-ink'
        )}
      >
        తెలుగు
      </button>
    </div>
  );
}
