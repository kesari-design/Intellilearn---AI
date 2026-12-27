import { FileText, Send, Square } from 'lucide-react';
import { Button } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function ChatInputBar({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming = false,
  selectedCount = 0,
  responseLang,
  onResponseLangChange,
}) {
  const { t } = useLanguage();

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isStreaming && value.trim()) {
        onSend?.();
      }
    }
  };

  return (
    <div className="border-t border-line bg-surface p-3 sm:p-4">
      <div className="mx-auto max-w-3xl space-y-2.5">
        {/* Compact Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium',
              selectedCount > 0
                ? 'border-primary/20 bg-primary-soft text-primary'
                : 'border-warning/30 bg-warning-soft text-warning'
            )}
          >
            <FileText className="h-3 w-3" aria-hidden="true" />
            {selectedCount} {t('chat.selectedDocs')}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="hidden text-ink-muted sm:inline">
              {t('chat.responseLangLabel')}:
            </span>
            <div className="inline-flex rounded-full border border-line bg-subtle/70 p-0.5">
              <button
                type="button"
                onClick={() => onResponseLangChange('en')}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-smooth',
                  responseLang === 'en'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onResponseLangChange('te')}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-smooth',
                  responseLang === 'te'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                )}
              >
                తెలుగు
              </button>
            </div>
          </div>
        </div>

        {/* Input Box */}
        <div className="flex items-end gap-2 rounded-card border border-line bg-canvas p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-smooth">
          <textarea
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('chat.inputPlaceholder')}
            className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {isStreaming ? (
            <Button variant="danger" size="sm" leftIcon={Square} onClick={onStop}>
              {t('chat.stopGenerating')}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              rightIcon={Send}
              disabled={!value.trim()}
              onClick={onSend}
            >
              {t('chat.send')}
            </Button>
          )}
        </div>

        <p className="text-center text-[11px] text-ink-muted">
          {t('chat.streamingNote')}
        </p>
      </div>
    </div>
  );
}
