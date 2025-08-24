import HeroSection from "@/components/HeroSection";
import Navigation from "@/components/Navigation";
import ProblemComponent from "@/components/ProblemComponent";
import Breakthrough from "@/components/Breakthrough";
import PoweredBy from "@/components/PoweredBy";
import Feasibility from "@/components/Feasibility";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navigation />
      <HeroSection />
      <ProblemComponent />
      <Breakthrough />
      <PoweredBy />
      <Feasibility />
      <Footer />
    </>
  );
}
