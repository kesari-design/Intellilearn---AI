import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { PrototypeBadge } from '../components/common/SharedWidgets';
import { Badge } from '../components/ui';
import { useLanguage } from '../i18n/LanguageContext';

export function AuthLayout({ title, subtitle, children }) {
  const { t } = useLanguage();

  const benefits = [t('auth.benefit1'), t('auth.benefit2'), t('auth.benefit3')];

  return (
    <div className="grid min-h-screen bg-canvas text-ink lg:grid-cols-12">
      {/* Left Brand Panel (Desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 lg:col-span-5 lg:flex xl:p-12">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
        <div className="relative">
          <Link to="/" className="inline-flex">
            <Logo showTagline />
          </Link>
        </div>

        <div className="relative space-y-6">
          <Badge tone="primary" icon={Sparkles}>
            {t('landing.badge')}
          </Badge>
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink">
            {t('auth.brandPanelTitle')}
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            {t('auth.brandPanelSubtitle')}
          </p>

          <ul className="space-y-3 pt-2">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          {/* Subtle grounded citation card */}
          <div className="rounded-card border border-line bg-canvas/80 p-4 shadow-card">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono">{t('landing.previewCitation')}</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {t('landing.previewAnswer')}
            </p>
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>© {new Date().getFullYear()} {t('brand.name')}</span>
          <PrototypeBadge />
        </div>
      </aside>

      {/* Right Form Column */}
      <div className="flex flex-col lg:col-span-7">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link to="/" className="lg:invisible">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-8">
          <div className="w-full max-w-md space-y-6 animate-fade-up">
            <div className="space-y-2 text-center sm:text-left">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-sm text-ink-secondary">{subtitle}</p>
              ) : null}
            </div>

            <div className="rounded-panel border border-line bg-surface p-6 shadow-card sm:p-7">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
