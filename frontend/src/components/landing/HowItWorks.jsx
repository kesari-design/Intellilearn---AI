import { Cpu, FileText, GraduationCap } from 'lucide-react';
import { Badge, Card } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

export function HowItWorks() {
  const { t } = useLanguage();

  const steps = [
    { number: '01', icon: FileText, title: t('landing.step1Title'), desc: t('landing.step1Desc') },
    { number: '02', icon: Cpu, title: t('landing.step2Title'), desc: t('landing.step2Desc') },
    { number: '03', icon: GraduationCap, title: t('landing.step3Title'), desc: t('landing.step3Desc') },
  ];

  return (
    <section id="how-it-works" className="border-t border-line py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <Badge tone="primary">{t('landing.howEyebrow')}</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
            {t('landing.howTitle')}
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
            {t('landing.howSubtitle')}
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map(({ number, icon: Icon, title, desc }) => (
            <Card key={number} padding="lg" className="relative flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-2xl font-bold text-line-strong">
                  {number}
                </span>
              </div>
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
