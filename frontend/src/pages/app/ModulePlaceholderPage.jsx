import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card } from '../../components/ui';
import { useLanguage } from '../../i18n/LanguageContext';

/**
 * Clean workspace shell placeholder for sidebar routes built in Phases 4–7.
 */
export default function ModulePlaceholderPage({ icon: Icon, titleKey, phaseKey }) {
  const { t } = useLanguage();

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl py-10 animate-fade-up">
        <Card padding="lg" className="flex flex-col items-center space-y-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            {Icon ? <Icon className="h-7 w-7" aria-hidden="true" /> : <Sparkles className="h-7 w-7" />}
          </div>
          <Badge tone="accent" icon={Sparkles}>
            {t('dashboard.scheduledFor')}: {t(phaseKey)}
          </Badge>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              {t(titleKey)}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-ink-secondary">
              {t('dashboard.comingSoonDesc')}
            </p>
          </div>
          <Link to="/app/dashboard" className="pt-2">
            <Button variant="secondary" leftIcon={ArrowLeft}>
              {t('dashboard.backToOverview')}
            </Button>
          </Link>
        </Card>
      </div>
    </DashboardLayout>
  );
}
