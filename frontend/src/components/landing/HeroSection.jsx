import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Button } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

export function HeroSection() {
  const { t } = useLanguage();

  const trustItems = [
    { icon: CheckCircle2, label: t('landing.trust1') },
    { icon: Sparkles, label: t('landing.trust2') },
    { icon: ShieldCheck, label: t('landing.trust3') },
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8">
        <div className="mx-auto max-w-3xl text-center space-y-6 animate-fade-up">
          <div className="flex justify-center">
            <Badge tone="primary" icon={Sparkles}>
              {t('landing.badge')}
            </Badge>
          </div>

          <h1 className="font-display text-[34px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[54px]">
            {t('landing.heroHeadlineLead')}
            <span className="text-brand-gradient">{t('landing.heroHeadlineAccent')}</span>
            {t('landing.heroHeadlineEnd')}
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t('landing.heroSubtitle')}
          </p>

          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <Link to="/register" className="w-full sm:w-auto">
              <Button variant="gradient" size="lg" rightIcon={ArrowRight} className="w-full sm:w-auto">
                {t('landing.ctaPrimary')}
              </Button>
            </Link>
            <a href="#features" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                {t('landing.ctaSecondary')}
              </Button>
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-ink-muted sm:text-sm">
            {trustItems.map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
