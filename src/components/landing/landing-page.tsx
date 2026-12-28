import { LandingNavbar } from "./navbar";
import { HeroSection } from "./hero-section";
import { ProblemSolutionSection } from "./problem-solution";
import { FeaturesGrid } from "./features-grid";
import { DailyFlowSection } from "./daily-flow-section";
import { RolesMatrixSection } from "./roles-matrix";
import { FaqSection } from "./faq-section";
import { CtaSection } from "./cta-section";
import { LandingFooter } from "./footer";

export function LandingPage() {
    return (
        <div className="min-h-screen bg-background text-foreground">
            <LandingNavbar />
            <main>
                <HeroSection />
                <ProblemSolutionSection />
                <FeaturesGrid />
                <DailyFlowSection />
                <RolesMatrixSection />
                <FaqSection />
                <CtaSection />
            </main>
            <LandingFooter />
        </div>
    );
}