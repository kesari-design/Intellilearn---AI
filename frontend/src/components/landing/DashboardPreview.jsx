import { useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Layers, MessageSquare, Sparkles } from 'lucide-react';
import { Badge, Tabs } from '../ui';
import { CitationChip, StatusBadge } from '../common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';

export function DashboardPreview() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('chat');

  const tabs = [
    { value: 'chat', label: t('landing.previewTabChat'), icon: MessageSquare },
    { value: 'summary', label: t('landing.previewTabSummary'), icon: BookOpen },
    { value: 'quiz', label: t('landing.previewTabQuiz'), icon: Layers },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-popover">
        {/* Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle/60 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
            </span>
            <span className="truncate font-mono text-xs text-ink-muted pl-2">
              {t('landing.previewWindowTitle')}
            </span>
          </div>
          <Tabs items={tabs} value={activeTab} onChange={setActiveTab} />
        </div>

        {/* Interactive Split Preview Body */}
        <div className="grid lg:grid-cols-12">
          {/* Document Context Sidebar Mock */}
          <div className="border-b border-line bg-canvas/60 p-5 lg:col-span-4 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between gap-2 pb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    Deep Learning Ch 1–4
                  </p>
                  <p className="text-xs text-ink-muted">86 {t('common.pages')} · 4 {t('common.chapters')}</p>
                </div>
              </div>
              <StatusBadge status="ready" />
            </div>

            <div className="space-y-2">
              {[
                { ch: 'Ch 1', title: 'Perceptrons & Activations', pg: '1–18', active: false },
                { ch: 'Ch 2', title: 'Backpropagation & Gradients', pg: '19–42', active: true },
                { ch: 'Ch 3', title: 'Convolutional Networks', pg: '43–64', active: false },
              ].map((item) => (
                <div
                  key={item.ch}
                  className={
                    item.active
                      ? 'flex items-center justify-between rounded-control border border-primary/25 bg-primary-soft px-3 py-2 text-xs'
                      : 'flex items-center justify-between rounded-control border border-line bg-surface px-3 py-2 text-xs'
                  }
                >
                  <span className={item.active ? 'font-semibold text-primary' : 'font-medium text-ink-secondary'}>
                    {item.ch} · {item.title}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">{item.pg}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Active Preview Workspace */}
          <div className="p-5 sm:p-6 lg:col-span-8">
            {activeTab === 'chat' ? (
              <div className="space-y-4">
                <div className="ml-auto max-w-md rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm text-white shadow-sm">
                  {t('landing.previewPrompt')}
                </div>
                <div className="max-w-xl space-y-3 rounded-2xl rounded-bl-sm border border-line bg-canvas/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('brand.name')}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {t('landing.previewAnswer')}
                  </p>
                  <CitationChip docTitle="Deep Learning Ch 1–4" page={24} chapter="Ch 2" />
                </div>
              </div>
            ) : null}

            {activeTab === 'summary' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">
                    {t('landing.previewSummaryHeading')}
                  </h3>
                  <Badge tone="accent" icon={Sparkles}>
                    {t('landing.previewTabSummary')}
                  </Badge>
                </div>
                <ul className="space-y-2.5">
                  {[
                    t('landing.previewSummary1'),
                    t('landing.previewSummary2'),
                    t('landing.previewSummary3'),
                  ].map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 rounded-control border border-line bg-canvas/70 px-3.5 py-2.5 text-sm text-ink-secondary"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {activeTab === 'quiz' ? (
              <div className="space-y-4">
                <div className="rounded-card border border-line bg-canvas/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary">{t('landing.previewQuizTag')}</span>
                    <StatusBadge status="medium" />
                  </div>
                  <p className="text-sm font-semibold text-ink">{t('landing.previewQuizQuestion')}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs text-ink-secondary">
                      {t('landing.previewQuizOpt1')}
                    </div>
                    <div className="rounded-control border border-success/40 bg-success-soft px-3 py-2 text-xs font-semibold text-success">
                      ✓ {t('landing.previewQuizOpt2')}
                    </div>
                    <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs text-ink-secondary">
                      {t('landing.previewQuizOpt3')}
                    </div>
                  </div>
                  <p className="text-xs font-medium text-success">{t('landing.previewQuizCorrect')}</p>
                </div>
                <div className="rounded-card border border-line bg-surface p-3.5 text-xs">
                  <p className="font-semibold text-ink">{t('landing.previewCardFront')}</p>
                  <p className="mt-1 text-ink-secondary">{t('landing.previewCardBack')}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
