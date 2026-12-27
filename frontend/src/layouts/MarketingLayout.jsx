import { LandingNavbar } from '../components/landing/LandingNavbar';
import { LandingFooter } from '../components/landing/LandingFooter';

export function MarketingLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <LandingNavbar />
      <main className="flex-1">{children}</main>
      <LandingFooter />
    </div>
  );
}
