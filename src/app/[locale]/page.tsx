import HeroSection from '@/components/features/HeroSection';
import LiveNeedsFeed from '@/components/features/LiveNeedsFeed';
import SimpleCategoryGrid from '@/components/features/SimpleCategoryGrid';
import PopularCategories from '@/components/features/PopularCategories';
import HowItWorks from '@/components/features/HowItWorks';
import InviteProCard from '@/components/features/InviteProCard';
import FAQ from '@/components/features/FAQ';
import PreFooterCTA from '@/components/features/PreFooterCTA';

export default function HomePage() {
  return (
    <>
      {/* Content first, like any marketplace: a short hero, then categories and
          live requests above the fold; the explaining comes after. */}
      <HeroSection />
      <PopularCategories />
      <LiveNeedsFeed />
      <HowItWorks />
      <SimpleCategoryGrid />
      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '0 24px 48px' }}>
        <InviteProCard />
      </div>
      <FAQ />
      <PreFooterCTA />
    </>
  );
}
