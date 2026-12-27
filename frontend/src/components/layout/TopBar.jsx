import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Menu, Search } from 'lucide-react';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { ThemeToggle } from '../common/ThemeToggle';
import { PrototypeBadge } from '../common/SharedWidgets';
import { Avatar } from '../ui';
import { allNavItems } from './navConfig';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { listNotifications } from '../../services/analyticsService';
import { cn } from '../../utils/classNames';

export function TopBar({ onOpenMobile }) {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const popoverRef = useRef(null);

  const activeItem = allNavItems.find((item) => location.pathname.startsWith(item.path));
  const pageTitle = activeItem ? t(activeItem.labelKey) : t('nav.overview');

  useEffect(() => {
    let mounted = true;
    listNotifications()
      .then((items) => {
        if (mounted) setNotifications(items);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/app/documents?q=${encodeURIComponent(trimmed)}`);
    setQuery('');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink lg:hidden transition-smooth"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h2 className="truncate font-display text-base font-semibold tracking-tight text-ink sm:text-lg">
          {pageTitle}
        </h2>
      </div>

      {/* Global Search (Desktop) */}
      <form
        onSubmit={handleSearchSubmit}
        className="hidden max-w-sm flex-1 md:flex"
        role="search"
      >
        <div className="relative flex w-full items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('dashboard.searchPlaceholder')}
            className="h-9 w-full rounded-control border border-line bg-subtle/60 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition-smooth"
          />
        </div>
      </form>

      {/* Right Controls */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <PrototypeBadge className="hidden xl:inline-flex" />
        <LanguageSwitcher />
        <ThemeToggle />

        {/* Notifications Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={t('dashboard.notifications')}
            aria-expanded={notifOpen}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink transition-smooth"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-surface"
                aria-hidden="true"
              />
            ) : null}
          </button>

          {notifOpen ? (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-card border border-line bg-surface shadow-popover animate-fade-up">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="text-sm font-semibold text-ink">
                  {t('dashboard.notifications')}
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('dashboard.markAllRead')}
                  </button>
                ) : null}
              </div>

              <div className="max-h-72 divide-y divide-line overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-ink-muted">
                    {t('dashboard.noNotifications')}
                  </p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        'space-y-0.5 px-4 py-3 text-xs transition-smooth',
                        item.unread ? 'bg-primary-soft/35' : 'bg-surface'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-ink">
                          {lang === 'te' ? item.titleTe : item.title}
                        </p>
                        <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                          {item.time}
                        </span>
                      </div>
                      <p className="text-ink-secondary">
                        {lang === 'te' ? item.detailTe : item.detail}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>

        <Link
          to="/app/settings"
          title={user?.fullName || t('dashboard.studentRole')}
          className="hidden sm:inline-flex"
        >
          <Avatar name={user?.fullName || 'Student'} size="sm" />
        </Link>
      </div>
    </header>
  );
}
