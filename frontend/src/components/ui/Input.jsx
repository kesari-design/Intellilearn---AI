import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/classNames';
import { useLanguage } from '../../i18n/LanguageContext';

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helper,
    leftIcon: LeftIcon,
    rightSlot,
    type = 'text',
    className,
    containerClassName,
    id,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const { t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink"
        >
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {LeftIcon ? (
          <LeftIcon
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
        ) : null}
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : helper ? `${inputId}-helper` : undefined}
          className={cn(
            'h-10 w-full rounded-control border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-smooth',
            LeftIcon && 'pl-9',
            (isPassword || rightSlot) && 'pr-10',
            error
              ? 'border-danger focus:border-danger'
              : 'border-line hover:border-line-strong focus:border-primary',
            'focus:outline-none focus:ring-2 focus:ring-primary/20',
            className
          )}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            className="absolute right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        ) : rightSlot ? (
          <div className="absolute right-2.5 flex items-center">{rightSlot}</div>
        ) : null}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={`${inputId}-helper`} className="text-xs text-ink-muted">
          {helper}
        </p>
      ) : null}
    </div>
  );
});
