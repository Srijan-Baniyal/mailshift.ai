"use client";

import { useEffect, useState } from "react";
import { HoverBorderGradient } from "./ui/hover-border-gradient";
import { CountUp } from "./ui/counting-animation";
import SpotlightButton from "./SpotLight";

export default function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="min-h-screen w-full bg-black relative">
      <div className="absolute inset-0 z-0">
        {Array.from({ length: 28 }).map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px bg-gray-500 opacity-40"
            style={{
              top: `${i * 40}px`,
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
        {Array.from({ length: 45 }).map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px bg-gray-500 opacity-40 "
            style={{
              left: `${i * 40}px`,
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
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto text-center">
            <div className="flex justify-center">
              <HoverBorderGradient>
                <span className="text-white">
                  ✨ Powered By OpenAI Revolution
                </span>
              </HoverBorderGradient>
            </div>

            <h1 className="font-serif text-5xl md:text-6xl lg:text-8xl font-bold mb-8 leading-none">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                FROM INBOX CHAOS
              </span>
              <br />
              <span className="text-white">TO CLARITY</span>
            </h1>

            <p className="text-2xl md:text-3xl text-gray-200 mb-12 max-w-4xl mx-auto leading-relaxed font-light">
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

            <div className="flex flex-col sm:flex-row gap-6 justify-center mb-16">
            <SpotlightButton text="Tame Your Inbox Beast" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "0s" }}
              >
                <div className="text-4xl font-bold text-blue-400 mb-2">
                  <CountUp to={95} format="percentage" effect="elastic" />
                </div>
                <div className="text-sm text-gray-300">Accuracy Rate</div>
              </div>
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "0.5s" }}
              >
                <div className="text-4xl font-bold mb-2 text-white">
                  <CountUp to={10} suffix="x" />
                </div>
                <div className="text-sm text-gray-300">Productivity</div>
              </div>
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "1s" }}
              >
                <div className="text-4xl font-bold mb-2 text-green-400">
                  <CountUp to={40} format="percentage" />
                </div>
                <div className="text-sm text-gray-300">Savings</div>
              </div>
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "1.5s" }}
              >
                <div className="text-4xl font-bold text-purple-400 mb-2">
                  <CountUp to={98} format="percentage" effect="fade" />
                </div>
                <div className="text-sm text-gray-300">Efficiency</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
