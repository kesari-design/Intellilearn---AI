import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { Button } from '../../components/ui';
import { useLanguage } from '../../i18n/LanguageContext';

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-16 items-center justify-between border-b border-line bg-surface px-4 sm:px-8">
        <Link to="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          {t('notFound.title')}
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-secondary">
          {t('notFound.description')}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="primary">{t('notFound.goHome')}</Button>
          </Link>
          <Link to="/app/dashboard">
            <Button variant="secondary">{t('notFound.goApp')}</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
