import { Globe2, Mic, Quote, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Badge, Card } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

export function AICapabilities() {
  const { t } = useLanguage();

  const capabilities = [
    { icon: Quote, title: t('landing.cap1Title'), desc: t('landing.cap1Desc') },
    { icon: Globe2, title: t('landing.cap2Title'), desc: t('landing.cap2Desc') },
    { icon: SlidersHorizontal, title: t('landing.cap3Title'), desc: t('landing.cap3Desc') },
    { icon: Mic, title: t('landing.cap4Title'), desc: t('landing.cap4Desc') },
  ];

  const highlights = [
    { label: t('landing.capCardMetric1'), value: 'PDF + OCR' },
    { label: t('landing.capCardMetric2'), value: 'Page-cited' },
    { label: t('landing.capCardMetric3'), value: 'EN / తెలుగు' },
    { label: t('landing.capCardMetric4'), value: '7 AI Tools' },
  ];

  return (
    <section id="ai-capabilities" className="border-t border-line bg-surface/50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <Badge tone="accent" icon={Sparkles}>
              {t('landing.capEyebrow')}
            </Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
              {t('landing.capTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
              {t('landing.capSubtitle')}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {highlights.map((item) => (
                <Card key={item.label} padding="sm" className="space-y-1">
                  <p className="font-display text-lg font-bold text-primary">{item.value}</p>
                  <p className="text-xs text-ink-muted">{item.label}</p>
                </Card>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {capabilities.map(({ icon: Icon, title, desc }) => (
              <Card key={title} padding="lg" className="space-y-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-base font-semibold text-ink">{title}</h3>
                <p className="text-sm leading-relaxed text-ink-secondary">{desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
