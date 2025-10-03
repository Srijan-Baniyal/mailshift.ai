"use client";

import { useEffect, useState } from "react";
import { TrendingDown, AlertTriangle, Clock, ChevronRight } from "lucide-react";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

export default function ProblemComponent() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeCard, setActiveCard] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    const interval = setInterval(() => {
      setActiveCard((prev) => (prev + 1) % 3);
    }, 4000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  const challenges = [
    {
      icon: TrendingDown,
      title: "Legacy System Crisis",
      description:
        "Manual processes create significant inefficiencies, resulting in billions in lost productivity and missed opportunities.",
      stat: "$50B",
      unit: "Lost Annually",
      color: "text-red-400",
    },
    {
      icon: AlertTriangle,
      title: "AI Implementation Gap",
      description:
        "85% of organizations struggle with AI adoption, creating vulnerability to disruption from AI-first competitors.",
      stat: "85%",
      unit: "Struggle with AI",
      color: "text-orange-400",
    },
    {
      icon: Clock,
      title: "Talent Migration",
      description:
        "Top talent gravitates toward AI-forward organizations, creating innovation gaps for traditional enterprises.",
      stat: "70%",
      unit: "Talent Shift",
      color: "text-yellow-400",
    },
  ];

  return (
    <section className="bg-black relative overflow-hidden py-20">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-gray-900/50 to-black" />

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] opacity-30" />
      </div>

      <div className="container mx-auto px-6 lg:px-8 relative z-10">
        <div className="max-w-6xl mx-auto justify-center">
          {/* Header */}
          <div
            className={`text-center mb-16 transition-all duration-1000 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div className="flex justify-center mb-6 sm:mb-8">
              <HoverBorderGradient>
                <span className="text-white text-sm sm:text-base">
                  ⚠️ Urgent Industry Challenges
                </span>
              </HoverBorderGradient>
            </div>

            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              The Crisis
              <span className="text-red-400"> Is Now</span>
            </h2>

            <p className="text-lg text-gray-300 max-w-3xl mx-auto leading-relaxed">
              Organizations worldwide are facing unprecedented challenges that
              threaten their competitive advantage and long-term survival.
            </p>
          </div>

          {/* Challenge Cards */}
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Stats Display */}
            <div
              className={`relative order-2 lg:order-1 transition-all duration-1000 delay-200 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <div className="relative bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-8 text-center shadow-2xl overflow-hidden">
                <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[radial-gradient(closest-side,rgba(239,68,68,0.1),transparent)] rounded-full" />
                {/* Circular progress indicator */}
                <div className="relative w-32 h-32 mx-auto mb-6">
                  <svg
                    className="w-32 h-32 transform -rotate-90"
                    viewBox="0 0 128 128"
                  >
                    {/* Background circle */}
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="none"
                      className="text-gray-700"
                    />
                    {/* Progress circle */}
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 56}`}
                      strokeDashoffset={`${
                        2 *
                        Math.PI *
                        56 *
                        (1 -
                          (challenges[activeCard].stat.includes("%")
                            ? parseInt(challenges[activeCard].stat) / 100
                            : challenges[activeCard].stat.includes("B")
                            ? 0.7
                            : 0.8))
                      }`}
                      className={`${challenges[activeCard].color} transition-all duration-1000 ease-out`}
                      style={{
                        strokeLinecap: "round",
                      }}
                    />
                  </svg>
                  {/* Stats in center */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-2">
                    <div className="text-3xl font-bold text-white mb-1">
                      {challenges[activeCard].stat}
                    </div>
                    <div
                      className={`text-xs font-medium text-center leading-tight ${challenges[activeCard].color}`}
                    >
                      {challenges[activeCard].unit}
                    </div>
                  </div>
                </div>

                <div className="text-xl font-semibold text-gray-200 mb-4">
                  {challenges[activeCard].title}
                </div>
                <div className="text-gray-400 leading-relaxed">
                  {challenges[activeCard].description}
                </div>

                {/* Progress indicators */}
                <div className="flex justify-center space-x-2 mt-6">
                  {challenges.map((_, index) => (
                    <button
                    type="button"
                    title="Select Challenge"
                      key={index}
                      onClick={() => setActiveCard(index)}
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        activeCard === index
                          ? "bg-red-400 w-6"
                          : "bg-gray-600 hover:bg-gray-500"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Challenge List */}
            <div
              className={`space-y-4 order-1 lg:order-2 transition-all duration-1000 delay-400 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              {challenges.map((challenge, index) => {
                const Icon = challenge.icon;
                const isActive = activeCard === index;

                return (
                  <div
                    key={index}
                    className={`relative p-6 rounded-xl border transition-all duration-500 cursor-pointer group overflow-hidden ${
                      isActive
                        ? "bg-gray-800/70 border-red-500/30 shadow-lg scale-105"
                        : "bg-gray-900/50 backdrop-blur-md border-gray-700/50 hover:border-red-500/30 hover:bg-gray-800/50"
                    }`}
                    onClick={() => setActiveCard(index)}
                  >
                    <div
                      className={`absolute -top-12 -right-12 w-48 h-48 bg-[radial-gradient(closest-side,rgba(239,68,68,0.08),transparent)] rounded-full transition-all duration-500 ${
                        isActive
                          ? "opacity-100 scale-150"
                          : "opacity-0 scale-100 group-hover:opacity-100 group-hover:scale-125"
                      }`}
                    />
                    {isActive && (
                      <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-12 bg-red-500 rounded-full" />
                    )}

                    <div className="flex items-start gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl bg-gray-700/50 flex items-center justify-center flex-shrink-0 transition-all duration-300 group-hover:scale-110 ${
                          isActive ? "bg-red-500/20" : ""
                        }`}
                      >
                        <Icon
                          className={`w-6 h-6 transition-colors duration-300 ${
                            isActive
                              ? "text-red-400"
                              : "text-gray-400 group-hover:text-white"
                          }`}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3
                          className={`font-semibold mb-2 transition-colors duration-300 text-lg ${
                            isActive
                              ? "text-white"
                              : "text-gray-200 group-hover:text-white"
                          }`}
                        >
                          {challenge.title}
                        </h3>
                        <p className="text-gray-400 leading-relaxed group-hover:text-gray-300 transition-colors duration-300">
                          {challenge.description}
                        </p>

                        {isActive && (
                          <div className="flex items-center text-red-400 font-medium mt-3">
                            <span className="text-sm">Active Challenge</span>
                            <ChevronRight className="w-4 h-4 ml-1 animate-pulse" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
