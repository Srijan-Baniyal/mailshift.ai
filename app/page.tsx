import HeroSection from "@/components/HeroSection";
import Navigation from "@/components/Navigation";
import ProblemComponent from "@/components/ProblemComponent";
import Breakthrough from "@/components/Breakthrough";
import PoweredBy from "@/components/PoweredBy";
import Feasibility from "@/components/Feasibility";
import Footer from "@/components/Footer";
import ScrollAnimation from "@/components/ScrollAnimation";

export default function Home() {
  return (
    <>
      <Navigation />
      <HeroSection />
      <ScrollAnimation>
        <ProblemComponent />
      </ScrollAnimation>
      <ScrollAnimation delay={200}>
        <Breakthrough />
      </ScrollAnimation>
      <ScrollAnimation delay={400}>
        <PoweredBy />
      </ScrollAnimation>
      <ScrollAnimation delay={600}>
        <Feasibility />
      </ScrollAnimation>
      <Footer />
    </>
  );
}
