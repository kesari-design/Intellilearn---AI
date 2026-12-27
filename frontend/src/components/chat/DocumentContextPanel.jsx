import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  FileText,
  History,
  MessageSquarePlus,
  Quote,
  Square,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Tabs } from '../ui';
import { StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatShortDate } from '../../utils/formatters';
import { cn } from '../../utils/classNames';

export function DocumentContextPanel({
  documents = [],
  selectedDocIds = [],
  onToggleDoc,
  onSelectAllReady,
  onClearDocs,
  conversations = [],
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  activeCitation,
  onInspectCitation,
}) {
  const { t, lang } = useLanguage();
  const [panelTab, setPanelTab] = useState('documents');

  const tabItems = [
    { value: 'documents', label: t('chat.tabDocuments'), icon: FileText },
    { value: 'history', label: t('chat.tabHistory'), icon: History },
  ];

  const readyDocs = documents.filter((d) => d.status === 'ready');

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Header + New Chat */}
      <div className="space-y-3 border-b border-line p-4">
        <Button
          variant="primary"
          size="sm"
          leftIcon={MessageSquarePlus}
          onClick={onNewChat}
          className="w-full"
        >
          {t('chat.newChat')}
        </Button>

        <Tabs
          items={tabItems}
          value={panelTab}
          onChange={setPanelTab}
          className="w-full grid grid-cols-2"
        />
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {panelTab === 'documents' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink-secondary">
                {selectedDocIds.length} {t('chat.selectedDocs')}
              </span>
              <div className="flex items-center gap-2">
                {readyDocs.length > 0 ? (
                  <button
                    type="button"
                    onClick={onSelectAllReady}
                    className="font-medium text-primary hover:text-primary-hover"
                  >
                    {t('chat.docCountAll')}
                  </button>
                ) : null}
                {selectedDocIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={onClearDocs}
                    className="text-ink-muted hover:text-ink"
                  >
                    {t('chat.clearSelection')}
                  </button>
                ) : null}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-ink-muted">
              {t('chat.selectDocsHint')}
            </p>

            {readyDocs.length === 0 ? (
              <div className="space-y-3 rounded-card border border-dashed border-line-strong bg-canvas/70 p-4 text-center">
                <p className="text-xs text-ink-secondary">{t('chat.noDocsIndexed')}</p>
                <Link to="/app/documents">
                  <Button variant="secondary" size="sm">
                    {t('chat.openDocuments')}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {readyDocs.map((doc) => {
                  const selected = selectedDocIds.includes(doc.id);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onToggleDoc(doc.id)}
                      aria-pressed={selected}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-card border p-3 text-left transition-smooth',
                        selected
                          ? 'border-primary/40 bg-primary-soft/60'
                          : 'border-line bg-canvas/50 hover:border-line-strong hover:bg-subtle/50'
                      )}
                    >
                      <span className={cn('mt-0.5 shrink-0', selected ? 'text-primary' : 'text-ink-muted')}>
                        {selected ? (
                          <CheckSquare className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Square className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p
                          className={cn(
                            'line-clamp-2 text-xs font-semibold leading-snug',
                            selected ? 'text-primary' : 'text-ink'
                          )}
                        >
                          {doc.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                          <span>{doc.pages} {t('common.pages')}</span>
                          <span>·</span>
                          <span>{doc.chapters?.length || 0} {t('common.chapters')}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Other non-ready docs shown for transparency */}
            {documents.some((d) => d.status !== 'ready') ? (
              <div className="space-y-2 pt-3 border-t border-line">
                {documents
                  .filter((d) => d.status !== 'ready')
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 rounded-control border border-line bg-subtle/40 px-3 py-2 opacity-75"
                    >
                      <span className="truncate text-xs text-ink-secondary">{doc.title}</span>
                      <StatusBadge status={doc.status} />
                    </div>
                  ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2">
            {conversations.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-muted">
                {t('chat.historyEmpty')}
              </p>
            ) : (
              conversations.map((conv) => {
                const active = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={cn(
                      'group flex items-start justify-between gap-2 rounded-card border p-3 transition-smooth',
                      active
                        ? 'border-primary/40 bg-primary-soft/60'
                        : 'border-line bg-canvas/50 hover:border-line-strong hover:bg-subtle/50'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv.id)}
                      className="min-w-0 flex-1 text-left space-y-1"
                    >
                      <p
                        className={cn(
                          'truncate text-xs font-semibold',
                          active ? 'text-primary' : 'text-ink'
                        )}
                      >
                        {conv.title}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {conv.messages?.length || 0} {t('chat.messagesCount')} ·{' '}
                        {formatShortDate(conv.updatedAt, lang)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(conv.id)}
                      title={t('chat.deleteThread')}
                      aria-label={t('chat.deleteThread')}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted opacity-0 hover:bg-danger-soft hover:text-danger group-hover:opacity-100 focus:opacity-100 transition-smooth"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Bottom Active Citation Preview Card */}
      <div className="border-t border-line bg-canvas/70 p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            <Quote className="h-3 w-3 text-primary" aria-hidden="true" />
            {t('chat.activeContext')}
          </span>
          {activeCitation ? (
            <Badge tone="primary">p. {activeCitation.page}</Badge>
          ) : null}
        </div>
        {activeCitation ? (
          <div className="space-y-2">
            <p className="truncate text-xs font-semibold text-ink">{activeCitation.docTitle}</p>
            <p className="line-clamp-2 text-[11px] leading-relaxed text-ink-secondary">
              {activeCitation.excerpt}
            </p>
            <button
              type="button"
              onClick={() => onInspectCitation?.(activeCitation)}
              className="text-xs font-medium text-primary hover:text-primary-hover"
            >
              {t('chat.inspectSource')} →
            </button>
          </div>
        ) : (
          <p className="text-[11px] leading-relaxed text-ink-muted">
            {t('chat.noActiveCitation')}
          </p>
        )}
      </div>
    </div>
  );
}
