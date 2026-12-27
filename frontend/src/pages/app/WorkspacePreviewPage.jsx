import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { PrototypeBadge } from '../../components/common/SharedWidgets';
import { Avatar, Badge, Button, Card } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../i18n/LanguageContext';

/**
 * Clean Phase 2 authenticated handoff screen.
 * Replaced by the full 12-item collapsible Sidebar & Student Dashboard in Phase 3.
 */
export default function WorkspacePreviewPage() {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.info(t('auth.authLogout'));
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-8">
        <Link to="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <PrototypeBadge className="hidden sm:inline-flex" />
          <LanguageSwitcher />
          <ThemeToggle />
          <Button variant="secondary" size="sm" leftIcon={LogOut} onClick={handleLogout}>
            {t('nav.signOut')}
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12 sm:px-6">
        <Card padding="lg" className="w-full space-y-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge tone="success" icon={ShieldCheck}>
              {t('auth.sessionLabel')}
            </Badge>
            <Badge tone="accent" icon={Sparkles}>
              {t('auth.phaseThreeBadge')}
            </Badge>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={user?.fullName || 'Student'} size="lg" />
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                {t('auth.signedInTitle')}
              </h1>
              <p className="text-sm text-ink-secondary">
                {user?.fullName} · <span className="font-mono text-xs">{user?.email}</span>
              </p>
            </div>
          </div>

          <p className="rounded-control border border-line bg-subtle/60 px-4 py-3 text-sm leading-relaxed text-ink-secondary">
            {t('auth.signedInSubtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/design-system">
              <Button variant="secondary">{t('auth.openDesignSystem')}</Button>
            </Link>
            <Link to="/">
              <Button variant="ghost">{t('notFound.goHome')}</Button>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
