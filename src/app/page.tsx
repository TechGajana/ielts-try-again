import CustomCursor from '@/components/marketing/CustomCursor';
import CursorSplash from '@/components/marketing/CursorSplash';
import SplashCursor from '@/components/marketing/SplashCursor';
import Navbar from '@/components/marketing/navbar';
import HeroSection from '@/components/marketing/hero-section';
import BrandStatement from '@/components/marketing/brand-statement';
import FactsSection from '@/components/marketing/facts-section';
import AudienceSection from '@/components/marketing/audience-section';
import ModulesSection from '@/components/marketing/modules-section';
import HowItWorks from '@/components/marketing/how-it-works';
import FeaturesSection from '@/components/marketing/features-section';
import PricingSection from '@/components/marketing/pricing-section';
import FAQSection from '@/components/marketing/faq-section';
import FinalCTA from '@/components/marketing/final-cta';
import Footer from '@/components/marketing/footer';

export default function LandingPage() {
  return (
    <div
      className="min-h-svh overflow-x-clip bg-white text-[#0C2144] antialiased"
      style={{ fontFamily: 'var(--font-body)' }}
    >
      <SplashCursor
        rainbow={false}
        size={1}
        force={1}
        swirl={3}
        trail={1}
        clickSplash={false}
        colors={['#ef4444']}
        theme="light"
        zIndex={40}
      />
      <CustomCursor />
      <CursorSplash />
      <Navbar />
      <main>
        <HeroSection />
        <BrandStatement />
        <FactsSection />
        <AudienceSection />
        <ModulesSection />
        <HowItWorks />
        <FeaturesSection />
        <PricingSection />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
