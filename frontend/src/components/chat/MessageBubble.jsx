import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Avatar } from '../ui';
import { CitationChip } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function MessageBubble({
  message,
  userName = 'Student',
  isStreaming = false,
  isLastAssistant = false,
  isBookmarked = false,
  onCopy,
  onRegenerate,
  onToggleBookmark,
  onCitationClick,
  onFollowUpClick,
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const isUser = message.role === 'user';

  const handleCopy = () => {
    onCopy?.(message.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-3 animate-fade-up">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed text-white shadow-sm sm:max-w-[75%]">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
        <Avatar name={userName} size="sm" className="hidden sm:inline-flex" />
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 animate-fade-up">
      <span
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-brand-gradient text-white shadow-sm"
        aria-hidden="true"
      >
        <Sparkles className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1 max-w-3xl space-y-3">
        <div className="rounded-2xl rounded-tl-sm border border-line bg-surface p-4 shadow-card sm:p-5">
          {/* Header Meta */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-primary">{t('brand.name')}</span>
            {message.language ? (
              <span className="rounded-full border border-line bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-ink-muted">
                {message.language === 'te' ? 'తెలుగు' : 'EN'}
              </span>
            ) : null}
          </div>

          {/* Answer Text */}
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
            {message.content || (isStreaming ? t('chat.thinking') : '')}
            {isStreaming ? (
              <span
                className="ml-1 inline-block h-4 w-1.5 rounded-sm bg-primary align-middle animate-pulse-cursor"
                aria-hidden="true"
              />
            ) : null}
          </div>

          {/* Source Citations */}
          {!isStreaming && message.citations?.length > 0 ? (
            <div className="mt-4 space-y-2 border-t border-line pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {t('chat.sourcesHeading')}
              </p>
              <div className="flex flex-wrap gap-2">
                {message.citations.map((cit) => (
                  <CitationChip
                    key={cit.id}
                    docTitle={cit.docTitle}
                    page={cit.page}
                    chapter={cit.chapter}
                    onClick={() => onCitationClick?.(cit)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* Action Toolbar */}
          {!isStreaming && message.content ? (
            <div className="mt-3.5 flex flex-wrap items-center gap-1 border-t border-line pt-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t('common.copied') : t('chat.copyAnswer')}
              </button>

              {isLastAssistant && onRegenerate ? (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('chat.regenerate')}
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => onToggleBookmark?.(message)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-smooth',
                  isBookmarked
                    ? 'bg-accent-soft text-accent'
                    : 'text-ink-muted hover:bg-subtle hover:text-ink'
                )}
              >
                <Bookmark
                  className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')}
                />
                {isBookmarked ? t('common.bookmarked') : t('common.bookmark')}
              </button>
            </div>
          ) : null}
        </div>

        {/* Follow-up Prompts */}
        {!isStreaming && isLastAssistant && message.followUps?.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-ink-muted">{t('chat.followUpHeading')}</p>
            <div className="flex flex-wrap gap-2">
              {message.followUps.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => onFollowUpClick?.(question)}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-xs font-medium text-ink-secondary hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary transition-smooth"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
