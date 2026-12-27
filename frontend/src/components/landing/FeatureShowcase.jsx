import {
  BookOpen,
  FileUp,
  Languages,
  Layers,
  MessageSquareText,
  Network,
} from 'lucide-react';
import { Card, Badge } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

export function FeatureShowcase() {
  const { t } = useLanguage();

  const features = [
    { icon: FileUp, title: t('landing.feat1Title'), desc: t('landing.feat1Desc'), tone: 'bg-primary-soft text-primary' },
    { icon: MessageSquareText, title: t('landing.feat2Title'), desc: t('landing.feat2Desc'), tone: 'bg-secondary-soft text-secondary' },
    { icon: Languages, title: t('landing.feat3Title'), desc: t('landing.feat3Desc'), tone: 'bg-accent-soft text-accent' },
    { icon: BookOpen, title: t('landing.feat4Title'), desc: t('landing.feat4Desc'), tone: 'bg-success-soft text-success' },
    { icon: Layers, title: t('landing.feat5Title'), desc: t('landing.feat5Desc'), tone: 'bg-warning-soft text-warning' },
    { icon: Network, title: t('landing.feat6Title'), desc: t('landing.feat6Desc'), tone: 'bg-primary-soft text-primary' },
  ];

  return (
    <section id="features" className="border-t border-line bg-surface/50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <Badge tone="neutral">{t('landing.featuresEyebrow')}</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
            {t('landing.featuresTitle')}
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
            {t('landing.featuresSubtitle')}
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, desc, tone }) => (
            <Card key={title} padding="lg" className="space-y-4 hover:border-line-strong hover:shadow-card-hover">
              <span className={`inline-flex h-11 w-11 items-center justify-center rounded-[12px] ${tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-ink">{title}</h3>
                <p className="text-sm leading-relaxed text-ink-secondary">{desc}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
