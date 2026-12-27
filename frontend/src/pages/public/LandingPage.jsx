import { MarketingLayout } from '../../layouts/MarketingLayout';
import { HeroSection } from '../../components/landing/HeroSection';
import { DashboardPreview } from '../../components/landing/DashboardPreview';
import { FeatureShowcase } from '../../components/landing/FeatureShowcase';
import { HowItWorks } from '../../components/landing/HowItWorks';
import { AICapabilities } from '../../components/landing/AICapabilities';
import { AnalyticsPreview } from '../../components/landing/AnalyticsPreview';

export default function LandingPage() {
  return (
    <MarketingLayout>
      <HeroSection />
      <DashboardPreview />
      <FeatureShowcase />
      <HowItWorks />
      <AICapabilities />
      <AnalyticsPreview />
    </MarketingLayout>
  );
}
