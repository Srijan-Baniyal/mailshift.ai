"use client";

import { useEffect, useState } from "react";
import { TrendingDown, AlertTriangle, Clock } from "lucide-react";
import { HoverBorderGradient } from "./ui/hover-border-gradient";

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
      title: "$50B Annual Impact",
      subtitle: "Legacy System Crisis",
      description:
        "Legacy systems and manual processes create significant inefficiencies, resulting in billions in lost productivity and missed market opportunities.",
      stat: "50B",
      unit: "Lost Annually",
      color: "from-red-500 to-orange-500",
    },
    {
      icon: AlertTriangle,
      title: "AI Implementation Gap",
      subtitle: "The Disruption Wave",
      description:
        "85% of organizations struggle with AI adoption, creating vulnerability to disruption from AI-first competitors who are reshaping market dynamics.",
      stat: "85%",
      unit: "Struggle with AI",
      color: "from-yellow-500 to-red-500",
    },
    {
      icon: Clock,
      title: "Talent Migration",
      subtitle: "The Great Exodus",
      description:
        "Top-tier talent increasingly gravitates toward AI-forward organizations, creating innovation gaps for traditional enterprises.",
      stat: "70%",
      unit: "Talent Shift",
      color: "from-orange-500 to-red-600",
    },
  ];

  return (
    <section className="min-h-screen w-full bg-black relative overflow-hidden py-12 sm:py-16 md:py-20 lg:py-32">
      <div className="absolute inset-0 z-0">
        {/* Animated diagonal grid lines */}
        {Array.from({ length: 25 }).map((_, i) => (
          <div
            key={`diagonal-${i}`}
            className="absolute h-px bg-gradient-to-r from-transparent via-red-500/15 to-transparent"
            style={{
              top: `${i * 45}px`,
              left: `-60%`,
              right: `-60%`,
              transform: `rotate(${12 + i * 1.5}deg) ${
                isVisible ? "scaleX(1)" : "scaleX(0)"
              }`,
              transformOrigin: "center",
              transition: `transform ${
                1.8 + i * 0.08
              }s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${i * 0.05}s`,
            }}
          />
        ))}

        {/* Floating particles with varied sizes */}
        {Array.from({ length: 15 }).map((_, i) => (
          <div
            key={`particle-${i}`}
            className={`absolute rounded-full animate-pulse ${
              i % 3 === 0
                ? "w-2 h-2 bg-red-400/40"
                : i % 3 === 1
                ? "w-1 h-1 bg-orange-400/30"
                : "w-1.5 h-1.5 bg-yellow-400/25"
            }`}
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDelay: `${i * 0.3}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          />
        ))}

        {/* Glowing orbs */}
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={`orb-${i}`}
            className="absolute rounded-full opacity-20 animate-pulse"
            style={{
              width: `${60 + Math.random() * 120}px`,
              height: `${60 + Math.random() * 120}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              background: `radial-gradient(circle, ${
                i % 2 === 0
                  ? "rgba(239, 68, 68, 0.3)"
                  : "rgba(251, 146, 60, 0.2)"
              } 0%, transparent 70%)`,
              animationDelay: `${i * 0.8}s`,
              animationDuration: `${4 + Math.random() * 2}s`,
            }}
          />
        ))}

        {/* Animated circuit-like lines */}
        <svg
          className="absolute inset-0 w-full h-full opacity-10"
          viewBox="0 0 1000 1000"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <path
              key={`circuit-${i}`}
              d={`M${100 + i * 120},${200 + i * 80} Q${300 + i * 50},${
                100 + i * 60
              } ${500 + i * 40},${300 + i * 70} T${800 + i * 20},${
                400 + i * 50
              }`}
              stroke="url(#gradient)"
              strokeWidth="1"
              fill="none"
              className="animate-pulse"
              style={{
                animationDelay: `${i * 0.5}s`,
                animationDuration: `${3 + i * 0.2}s`,
              }}
            />
          ))}
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="transparent" />
              <stop offset="50%" stopColor="rgba(239, 68, 68, 0.4)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Enhanced gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-red-900/15 via-black to-orange-900/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 sm:mb-16 md:mb-20 flex flex-col items-center gap-3 sm:gap-4">
            <div className="flex justify-center mb-4 sm:mb-6 md:mb-8">
              <HoverBorderGradient>
                <span className="text-red-400 font-semibold tracking-wide text-sm sm:text-base">
                  🧗🏻 Critical Challenge
                </span>
              </HoverBorderGradient>
            </div>

            <h2 className="font-serif font-bold mb-6 sm:mb-8">
              <span className="bg-gradient-to-r from-red-400 via-orange-400 to-yellow-400 bg-clip-text text-transparent text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl leading-tight">
                THE CRISIS
              </span>
              <br />
              <span className="text-white/80 text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl leading-tight">
                IS NOW
              </span>
            </h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 sm:gap-10 md:gap-12 lg:gap-16 items-center">
            <div className="relative order-2 lg:order-1">
              <div className="aspect-square max-w-xs sm:max-w-sm md:max-w-md mx-auto relative">
                <div className="absolute inset-0 rounded-full border-2 sm:border-4 border-red-500/20 animate-pulse" />
                <div
                  className="absolute inset-0 rounded-full border-2 sm:border-4 border-transparent border-t-red-500 shadow-lg shadow-red-500/20 animate-spin"
                  style={{
                    animationDuration: "8s",
                  }}
                ></div>

                <div className="absolute inset-4 sm:inset-6 md:inset-8 rounded-full bg-gradient-to-br from-red-500/10 to-orange-500/10 backdrop-blur-sm border border-red-500/20 flex flex-col items-center justify-center shadow-2xl shadow-red-500/10">
                  <div className="text-center flex flex-col items-center justify-center h-full w-full p-4">
                    <div
                      className={`font-bold bg-gradient-to-r ${challenges[activeCard].color} bg-clip-text text-transparent mb-1 sm:mb-2 transition-all duration-500 flex items-center justify-center w-full text-4xl sm:text-5xl md:text-6xl lg:text-7xl`}
                      style={{
                        filter: "drop-shadow(0 0 20px rgba(239, 68, 68, 0.3))",
                        height: "60px sm:70px md:80px",
                        minWidth: "150px sm:180px md:200px",
                      }}
                    >
                      {challenges[activeCard].stat}
                    </div>
                    <div
                      className="text-red-400 font-semibold mb-2 sm:mb-3 md:mb-4 flex items-center justify-center w-full text-sm sm:text-base md:text-lg"
                      style={{
                        height: "20px sm:24px md:28px",
                        minWidth: "120px sm:150px md:180px",
                      }}
                    >
                      {challenges[activeCard].unit}
                    </div>
                    <div
                      className="text-white/80 font-semibold flex items-center justify-center text-center px-2 sm:px-4 w-full text-base sm:text-lg md:text-xl"
                      style={{
                        height: "24px sm:28px md:32px",
                        minWidth: "160px sm:200px md:220px",
                      }}
                    >
                      {challenges[activeCard].subtitle}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 sm:space-y-6 order-1 lg:order-2">
              {challenges.map((challenge, index) => {
                const Icon = challenge.icon;
                const isActive = activeCard === index;

                return (
                  <div
                    key={index}
                    className={`relative p-4 sm:p-6 md:p-8 rounded-xl sm:rounded-2xl border transition-all duration-500 cursor-pointer group ${
                      isActive
                        ? "bg-gradient-to-r from-red-500/10 to-orange-500/10 border-red-500/30 scale-[1.02] sm:scale-105 shadow-2xl shadow-red-500/10"
                        : "bg-black/40 border-white/10 hover:border-red-500/20 hover:bg-red-500/5 hover:scale-[1.01] sm:hover:scale-102"
                    }`}
                    onClick={() => setActiveCard(index)}
                  >
                    {isActive && (
                      <div className="absolute -left-0.5 sm:-left-1 top-1/2 -translate-y-1/2 w-0.5 sm:w-1 h-12 sm:h-16 bg-gradient-to-b from-red-500 to-orange-500 rounded-full shadow-lg shadow-red-500/50"></div>
                    )}

                    <div className="flex items-start gap-3 sm:gap-4">
                      <div
                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br ${
                          challenge.color
                        } bg-opacity-20 flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                          isActive ? "shadow-lg shadow-red-500/20" : ""
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-300 text-white ${
                            isActive
                              ? "text-white"
                              : "text-red-400 group-hover:text-white"
                          }`}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3
                          className={`font-bold mb-1 sm:mb-2 transition-colors duration-300 text-lg sm:text-xl md:text-2xl ${
                            isActive
                              ? "text-white"
                              : "text-white/90 group-hover:text-white"
                          }`}
                        >
                          {challenge.title}
                        </h3>
                        <p className="text-gray-300 leading-relaxed group-hover:text-gray-200 transition-colors duration-300 text-sm sm:text-base">
                          {challenge.description}
                        </p>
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
