import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut, X } from 'lucide-react';
import { Logo } from '../common/Logo';
import { Avatar } from '../ui';
import { navGroups } from './navConfig';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/classNames';

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    onCloseMobile?.();
    toast.info(t('auth.authLogout'));
    navigate('/login', { replace: true });
  };

  const renderNavContent = (isCompact) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-line',
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <Link
          to="/app/dashboard"
          onClick={onCloseMobile}
          className="min-w-0 rounded-lg focus-visible:outline-primary"
        >
          <Logo collapsed={isCompact} />
        </Link>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t('common.close')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink lg:hidden transition-smooth"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Desktop collapse button */}
        {!isCompact ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t('nav.collapseSidebar')}
            title={t('nav.collapseSidebar')}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:inline-flex transition-smooth"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Expand handle when collapsed */}
      {isCompact ? (
        <div className="hidden justify-center pt-2 lg:flex">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t('nav.expandSidebar')}
            title={t('nav.expandSidebar')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Scrollable Navigation Groups */}
      <nav
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        aria-label="Workspace navigation"
      >
        {navGroups.map((group) => (
          <div key={group.id} className="space-y-1">
            {!isCompact ? (
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {t(group.labelKey)}
              </p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-line" aria-hidden="true" />
            )}

            {group.items
              .filter((item) => !item.roles || item.roles.includes(user?.role))
              .map((item) => {
              const Icon = item.icon;
              const label = t(item.labelKey);

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onCloseMobile}
                  title={isCompact ? label : undefined}
                  aria-label={isCompact ? label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center rounded-control text-sm font-medium transition-smooth',
                      isCompact
                        ? 'mx-auto h-10 w-10 justify-center'
                        : 'gap-3 px-2.5 py-2',
                      isActive
                        ? 'bg-primary-soft text-primary'
                        : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'h-[18px] w-[18px] shrink-0 transition-smooth',
                          isActive ? 'text-primary' : 'text-ink-muted group-hover:text-ink'
                        )}
                        aria-hidden="true"
                      />
                      {!isCompact ? <span className="truncate">{label}</span> : null}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Profile & Sign Out */}
      <div className="shrink-0 border-t border-line p-3">
        {isCompact ? (
          <div className="flex flex-col items-center gap-2">
            <Link to="/app/settings" title={user?.fullName || t('dashboard.studentRole')}>
              <Avatar name={user?.fullName || 'Student'} size="sm" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={t('nav.signOut')}
              aria-label={t('nav.signOut')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-card border border-line bg-subtle/50 p-2">
            <Link to="/app/settings" onClick={onCloseMobile} className="shrink-0">
              <Avatar name={user?.fullName || 'Student'} size="sm" />
            </Link>
            <Link
              to="/app/settings"
              onClick={onCloseMobile}
              className="min-w-0 flex-1 leading-tight"
            >
              <p className="truncate text-xs font-semibold text-ink">
                {user?.fullName || t('dashboard.studentRole')}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {user?.email || t('dashboard.studentRole')}
              </p>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={t('nav.signOut')}
              aria-label={t('nav.signOut')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-line bg-sidebar lg:block transition-smooth',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-sidebar shadow-popover">
            {renderNavContent(false)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
