import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo';
import { PrototypeBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';

export function LandingFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Logo showTagline />
            <p className="max-w-md text-sm leading-relaxed text-ink-secondary">
              {t('brand.subtitle')}
            </p>
            <PrototypeBadge />
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t('landing.footerProduct')}
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li>
                <a href="#features" className="hover:text-ink transition-smooth">
                  {t('landing.navFeatures')}
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-ink transition-smooth">
                  {t('landing.navHowItWorks')}
                </a>
              </li>
              <li>
                <a href="#ai-capabilities" className="hover:text-ink transition-smooth">
                  {t('landing.navCapabilities')}
                </a>
              </li>
              <li>
                <a href="#analytics" className="hover:text-ink transition-smooth">
                  {t('landing.navAnalytics')}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t('landing.footerPlatform')}
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to="/login" className="hover:text-ink transition-smooth">
                  {t('auth.signIn')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ink transition-smooth">
                  {t('auth.signUp')}
                </Link>
              </li>
              <li>
                <Link to="/design-system" className="hover:text-ink transition-smooth">
                  {t('landing.footerDesignSystem')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {t('landing.footerRights')}</p>
          <p>{t('landing.footerNote')}</p>
        </div>
      </div>
    </footer>
  );
}
