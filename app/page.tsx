import { YeodamHeader } from "@/components/yeodam-header";
import { HeroSlider } from "@/components/hero-slider";
import { YeodamHero } from "@/components/yeodam-hero";
import { ProblemSection } from "@/components/problem-section";
import { SolutionSection } from "@/components/solution-section";
import { ScenarioSection } from "@/components/scenario-section";
import { CoreValueSection } from "@/components/core-value-section";
import { WaitingListSection } from "@/components/waiting-list-section";
import { YeodamFooter } from "@/components/yeodam-footer";
import { Pricing } from "@/components/pricing";

export default function Home() {
  return (
    <div className="min-h-screen">
      <YeodamHeader />
      <main>
        <HeroSlider />
        <YeodamHero />
        <ProblemSection />
        <SolutionSection />
        <ScenarioSection />
        <CoreValueSection />
        <Pricing />
        <WaitingListSection />
      </main>
      <YeodamFooter />
    </div>
  );
}
