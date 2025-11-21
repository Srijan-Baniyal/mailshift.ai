"use client";

import { useEffect, useState } from "react";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/counting-animation";
import SpotlightButton from "@/components/SpotLight";
import { Icons } from "@/components/icons";

export default function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [gridDimensions, setGridDimensions] = useState({
    horizontal: 28,
    vertical: 45,
  });

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);

    const updateGridDimensions = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const spacing = width < 768 ? 30 : 40;

      setGridDimensions({
        horizontal: Math.min(Math.ceil(height / spacing), 30),
        vertical: Math.min(Math.ceil(width / spacing), 50),
      });
    };

    updateGridDimensions();
    window.addEventListener("resize", updateGridDimensions);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateGridDimensions);
    };
  }, []);

  const gridSpacing =
    typeof window !== "undefined" && window.innerWidth < 768 ? 30 : 40;

  return (
    <div className="min-h-screen w-full bg-black relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        {Array.from({ length: gridDimensions.horizontal }).map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px bg-gray-500 opacity-40"
            style={{
              top: `${i * gridSpacing}px`,
              left: 0,
              right: 0,
              transformOrigin: i % 2 === 0 ? "left" : "right",
              transform: isVisible ? "scaleX(1)" : "scaleX(0)",
              transition: `transform ${
                1.8 + Math.sin(i * 0.1) * 0.3
              }s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${
                i * 0.04 + Math.random() * 0.02
              }s`,
            }}
          />
        ))}
      </div>
      <div className="absolute inset-0 z-0">
        {Array.from({ length: gridDimensions.vertical }).map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px bg-gray-500 opacity-40"
            style={{
              left: `${i * gridSpacing}px`,
              top: 0,
              bottom: 0,
              transformOrigin: i % 2 === 0 ? "top" : "bottom",
              transform: isVisible ? "scaleY(1)" : "scaleY(0)",
              transition: `transform ${
                1.6 + Math.sin(i * 0.15) * 0.4
              }s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${
                i * 0.025 + Math.random() * 0.015
              }s`,
            }}
          />
        ))}
      </div>
      <section className="min-h-screen flex items-center justify-center relative z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-transparent to-black/50" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-6xl mx-auto text-center">
            <div className="flex justify-center mb-6 sm:mb-8">
              <HoverBorderGradient>
                <span className="text-white text-sm sm:text-base">
                  ✨ Powered By OpenAI Revolution
                </span>
              </HoverBorderGradient>
            </div>

            <h1 className="font-sans text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6 sm:mb-8 leading-tight sm:leading-none">
              <span className="bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent block sm:inline">
                FROM INBOX CHAOS
              </span>
              <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent block sm:inline">TO CLARITY</span>
            </h1>

            <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-gray-200 mb-8 sm:mb-12 max-w-4xl mx-auto leading-relaxed font-light px-2 sm:px-0">
              Turn scattered email threads into{" "}
              <span className="text-blue-400 font-semibold">
                clear, connected knowledge.
              </span>{" "}
              Perfect for teams who need
              <span className="font-semibold text-white">
                {" "}
                alignment without the inbox chaos.
              </span>
            </p>

            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center mb-12 sm:mb-16 px-4 sm:px-0">
                <SpotlightButton text="Tame Your Inbox Beast" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8 max-w-4xl mx-auto px-2 sm:px-0">
              <div
                className="glass-card p-4 sm:p-6 rounded-xl animate-float"
                style={{ animationDelay: "0s" }}
              >
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-400 mb-1 sm:mb-2">
                  <CountUp to={95} format="percentage" effect="elastic" />
                </div>
                <div className="text-xs sm:text-sm text-gray-300">
                  Accuracy Rate
                </div>
              </div>
              <div
                className="glass-card p-4 sm:p-6 rounded-xl animate-float"
                style={{ animationDelay: "0.5s" }}
              >
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 sm:mb-2 text-white">
                  <CountUp to={10} suffix="x" />
                </div>
                <div className="text-xs sm:text-sm text-gray-300">
                  Productivity
                </div>
              </div>
              <div
                className="glass-card p-4 sm:p-6 rounded-xl animate-float"
                style={{ animationDelay: "1s" }}
              >
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 sm:mb-2 text-green-400">
                  <CountUp to={40} format="percentage" />
                </div>
                <div className="text-xs sm:text-sm text-gray-300">Savings</div>
              </div>
              <div
                className="glass-card p-4 sm:p-6 rounded-xl animate-float"
                style={{ animationDelay: "1.5s" }}
              >
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-purple-400 mb-1 sm:mb-2">
                  <CountUp to={98} format="percentage" effect="fade" />
                </div>
                <div className="text-xs sm:text-sm text-gray-300">
                  Efficiency
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
