import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../utils/classNames';
import { useLanguage } from '../i18n/LanguageContext';

const ToastContext = createContext(null);

const toastStyles = {
  success: {
    icon: CheckCircle2,
    classes: 'border-success/25 bg-surface text-ink',
    iconClass: 'text-success',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-danger/25 bg-surface text-ink',
    iconClass: 'text-danger',
  },
  info: {
    icon: Info,
    classes: 'border-primary/25 bg-surface text-ink',
    iconClass: 'text-primary',
  },
};

export function ToastProvider({ children }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ message, tone = 'info', duration = 3600 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      toast: pushToast,
      success: (message) => pushToast({ message, tone: 'success' }),
      error: (message) => pushToast({ message, tone: 'error' }),
      info: (message) => pushToast({ message, tone: 'info' }),
      dismiss,
    }),
    [pushToast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((item) => {
          const style = toastStyles[item.tone] || toastStyles.info;
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-card border px-4 py-3 shadow-popover animate-fade-up',
                style.classes
              )}
              role="status"
            >
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', style.iconClass)} aria-hidden="true" />
              <p className="flex-1 text-sm font-medium leading-snug">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label={t('common.dismiss')}
                className="rounded-md p-0.5 text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
