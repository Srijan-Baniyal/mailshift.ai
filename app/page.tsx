import HeroSection from "@/components/FrontFace/HeroSection";
import Navigation from "@/components/Navigation";
import ProblemComponent from "@/components/FrontFace/ProblemComponent";
import Breakthrough from "@/components/FrontFace/Breakthrough";
import PoweredBy from "@/components/FrontFace/PoweredBy";
import Feasibility from "@/components/FrontFace/Feasibility";
import Footer from "@/components/Footer";
import ScrollAnimation from "@/components/FrontFace/ScrollAnimation";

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
