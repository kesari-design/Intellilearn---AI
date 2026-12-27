import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '../common/Logo';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { ThemeToggle } from '../common/ThemeToggle';
import { Button } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export function LandingNavbar() {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#features', label: t('landing.navFeatures') },
    { href: '#how-it-works', label: t('landing.navHowItWorks') },
    { href: '#ai-capabilities', label: t('landing.navCapabilities') },
    { href: '#analytics', label: t('landing.navAnalytics') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="min-w-0 shrink focus-visible:rounded-lg">
          <Logo />
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-ink-secondary hover:text-ink transition-smooth"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <LanguageSwitcher />
          <ThemeToggle />
          {isAuthenticated ? (
            <Link to="/app/dashboard">
              <Button variant="primary" size="sm">
                {t('notFound.goApp')}
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  {t('landing.navSignIn')}
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  {t('landing.ctaPrimary')}
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          <LanguageSwitcher />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t('common.close') : 'Toggle menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-surface text-ink hover:bg-subtle transition-smooth"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen ? (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden animate-fade-up">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-control px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-smooth"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            {isAuthenticated ? (
              <Link to="/app/dashboard" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">
                  {t('notFound.goApp')}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    {t('landing.navSignIn')}
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    {t('landing.ctaPrimary')}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
