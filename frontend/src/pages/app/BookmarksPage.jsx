import { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookOpenText, Check, Copy, MessageSquareText, Search, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Card, EmptyState, Input } from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { deleteBookmark, listBookmarks, readBookmarks } from '../../services/chatService';
import { formatShortDate } from '../../utils/formatters';
import { cn } from '../../utils/classNames';

export default function BookmarksPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [bookmarks, setBookmarks] = useState(() => readBookmarks());
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let mounted = true;
    listBookmarks()
      .then((items) => {
        if (mounted && Array.isArray(items)) setBookmarks(items);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return (
        item.title?.toLowerCase().includes(q) ||
        item.content?.toLowerCase().includes(q) ||
        item.docTitle?.toLowerCase().includes(q)
      );
    });
  }, [bookmarks, filterType, search]);

  const handleRemove = async (item) => {
    const prev = bookmarks;
    setBookmarks((list) => list.filter((b) => b.id !== item.id));
    try {
      await deleteBookmark(item.id);
      toast.info(t('bookmarks.removedMsg'));
    } catch {
      setBookmarks(prev);
      toast.error(t('states.errorDescription'));
    }
  };

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.content || item.title);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedId(item.id);
    toast.success(t('bookmarks.copiedMsg'));
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('bookmarks.pageTitle')}
          subtitle={t('bookmarks.pageSubtitle')}
          actions={
            <Badge tone="primary" icon={Bookmark}>
              {bookmarks.length} {t('bookmarks.savedCount')}
            </Badge>
          }
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            placeholder={t('bookmarks.searchPlaceholder')}
            leftIcon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            containerClassName="sm:max-w-sm flex-1"
          />

          <div className="flex flex-wrap gap-1.5">
            {[
              { value: 'all', label: t('bookmarks.filterAll') },
              { value: 'chat', label: t('bookmarks.filterChat') },
              { value: 'summary', label: t('bookmarks.filterSummary') },
            ].map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setFilterType(chip.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-smooth',
                  filterType === chip.value
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-surface text-ink-secondary hover:text-ink'
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title={t('bookmarks.emptyTitle')}
            description={t('bookmarks.emptyDesc')}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((item) => (
              <Card key={item.id} className="flex h-full flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Badge
                      tone={item.type === 'chat' ? 'secondary' : 'accent'}
                      icon={item.type === 'chat' ? MessageSquareText : BookOpenText}
                    >
                      {item.type === 'chat' ? t('bookmarks.filterChat') : t('bookmarks.filterSummary')}
                    </Badge>
                    <span className="text-[11px] text-ink-muted">
                      {formatShortDate(item.createdAt, lang)}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">
                    {item.content}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="truncate font-mono text-[11px] text-ink-muted">
                    {item.docTitle}
                    {item.page ? ` · p. ${item.page}` : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      aria-label={t('common.copy')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      aria-label={t('common.delete')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
