import { cn } from '../../utils/classNames';

export function Logo({ collapsed = false, showTagline = false, className }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-gradient shadow-sm"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M4.5 17.5V6.5C4.5 5.948 4.948 5.5 5.5 5.5H10C11.657 5.5 13 6.843 13 8.5V18.5C13 17.948 12.552 17.5 12 17.5H4.5Z"
            stroke="white"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 5.5H16C14.343 5.5 13 6.843 13 8.5V18.5C13 17.948 13.448 17.5 14 17.5H19.5C20.052 17.5 20.5 17.052 20.5 16.5V6.5C20.5 5.948 20.052 5.5 19.5 5.5Z"
            stroke="white"
            strokeOpacity="0.72"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="8.75" cy="11.5" r="1.35" fill="white" />
        </svg>
      </span>
      {!collapsed ? (
        <div className="leading-tight">
          <div className="font-display text-[15px] font-bold tracking-tight text-ink">
            IntelliLearn <span className="text-primary">AI</span>
          </div>
          {showTagline ? (
            <p className="text-[11px] font-medium text-ink-muted">
              Your Knowledge. Your AI. Your Future.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
