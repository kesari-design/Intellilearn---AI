import { LayoutGrid, List, Search } from 'lucide-react';
import { Input } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/classNames';

export function DocumentFilters({
  search,
  onSearchChange,
  subject,
  onSubjectChange,
  subjects = [],
  status,
  onStatusChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  resultCount,
}) {
  const { t } = useLanguage();

  const statusChips = [
    { value: 'all', label: t('common.all') },
    { value: 'ready', label: t('status.ready') },
    { value: 'processing', label: t('status.processing') },
    { value: 'queued', label: t('status.queued') },
    { value: 'failed', label: t('status.failed') },
  ];

  const selectClass =
    'h-10 rounded-control border border-line bg-surface px-3 text-sm text-ink hover:border-line-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-smooth';

  return (
    <div className="space-y-3">
      {/* Row 1: Search, Subject, Sort, View Toggle */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Input
          placeholder={t('documents.searchPlaceholder')}
          leftIcon={Search}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          containerClassName="flex-1"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            aria-label={t('common.filter')}
            className={selectClass}
          >
            <option value="all">{t('documents.allSubjects')}</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort documents"
            className={selectClass}
          >
            <option value="newest">{t('documents.sortNewest')}</option>
            <option value="title">{t('documents.sortTitle')}</option>
            <option value="pages">{t('documents.sortPages')}</option>
            <option value="progress">{t('documents.sortProgress')}</option>
          </select>

          <div className="inline-flex items-center rounded-control border border-line bg-surface p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label={t('documents.gridView')}
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition-smooth',
                viewMode === 'grid'
                  ? 'bg-primary-soft text-primary'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label={t('documents.listView')}
              aria-pressed={viewMode === 'list'}
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition-smooth',
                viewMode === 'list'
                  ? 'bg-primary-soft text-primary'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Status Filter Chips + Result Count */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
          {statusChips.map((chip) => {
            const active = status === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => onStatusChange(chip.value)}
                aria-pressed={active}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-smooth',
                  active
                    ? 'border-primary bg-primary text-white shadow-sm'
                    : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-ink-muted">
          <span className="font-mono text-ink">{resultCount}</span> {t('documents.resultsCount')}
        </p>
      </div>
    </div>
  );
}
