"use client";

import {
  ArrowRight,
  Sparkles,
  Zap,
  Brain,
  Target,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";

export default function Breakthrough() {
  const [activeStep, setActiveStep] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);

  const breakthroughSteps = [
    {
      phase: "RECOGNITION",
      title: "The Problem Era",
      description: "Traditional systems failing at scale",
      icon: Target,
      status: "past",
    },
    {
      phase: "INNOVATION",
      title: "The Research Phase",
      description: "Years of AI development and testing",
      icon: Brain,
      status: "past",
    },
    {
      phase: "BREAKTHROUGH",
      title: "The Autonomous Revolution",
      description: "Self-evolving AI ecosystem achieved",
      icon: Sparkles,
      status: "current",
    },
    {
      phase: "TRANSFORMATION",
      title: "The New Standard",
      description: "Industry-wide adoption and evolution",
      icon: Zap,
      status: "future",
    },
  ];

  const capabilities = [
    {
      title: "Quantum-Speed Processing",
      description:
        "Processes complex decisions 1000x faster than human cognition",
      metric: "1000x",
      unit: "Faster",
    },
    {
      title: "Predictive Intelligence",
      description:
        "Anticipates market changes and customer needs before they happen",
      metric: "99.7%",
      unit: "Accuracy",
    },
    {
      title: "Self-Optimizing Architecture",
      description:
        "Continuously improves performance without human intervention",
      metric: "24/7",
      unit: "Evolution",
    },
  ];

  useEffect(() => {
    const timer = setTimeout(() => setIsRevealed(true), 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % breakthroughSteps.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-screen bg-black overflow-hidden">
      <div className="absolute inset-0">
        {/* Dynamic mesh gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900" />
        <div className="absolute inset-0 bg-gradient-to-tr from-blue-900/30 via-transparent to-purple-900/30" />

        {/* Animated mesh grid with mobile-friendly sizing */}
        <svg className="absolute inset-0 w-full h-full opacity-20">
          <defs>
            <pattern
              id="breakthrough-grid"
              width="30"
              height="30"
              patternUnits="userSpaceOnUse"
              className="md:w-40 md:h-40"
            >
              <path
                d="M 30 0 L 0 0 0 30"
                fill="none"
                stroke="url(#breakthrough-gradient)"
                strokeWidth="0.5"
              />
            </pattern>
            <linearGradient
              id="breakthrough-gradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.6" />
            </linearGradient>

            {/* Neural network pattern */}
            <pattern
              id="neural-pattern"
              width="60"
              height="60"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="30"
                cy="30"
                r="1"
                fill="url(#breakthrough-gradient)"
                opacity="0.3"
              />
              <circle
                cx="10"
                cy="10"
                r="0.5"
                fill="url(#breakthrough-gradient)"
                opacity="0.2"
              />
              <circle
                cx="50"
                cy="20"
                r="0.5"
                fill="url(#breakthrough-gradient)"
                opacity="0.2"
              />
              <circle
                cx="20"
                cy="50"
                r="0.5"
                fill="url(#breakthrough-gradient)"
                opacity="0.2"
              />
              <line
                x1="30"
                y1="30"
                x2="10"
                y2="10"
                stroke="url(#breakthrough-gradient)"
                strokeWidth="0.2"
                opacity="0.1"
              />
              <line
                x1="30"
                y1="30"
                x2="50"
                y2="20"
                stroke="url(#breakthrough-gradient)"
                strokeWidth="0.2"
                opacity="0.1"
              />
              <line
                x1="30"
                y1="30"
                x2="20"
                y2="50"
                stroke="url(#breakthrough-gradient)"
                strokeWidth="0.2"
                opacity="0.1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#breakthrough-grid)" />
          <rect
            width="100%"
            height="100%"
            fill="url(#neural-pattern)"
            opacity="0.3"
          />
        </svg>

        {/* Enhanced floating elements with mobile-optimized sizes */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Large ambient orbs */}
          <div className="absolute top-10 left-5 w-20 h-20 md:w-32 md:h-32 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-full blur-2xl animate-float-slow" />
          <div className="absolute top-32 right-5 w-16 h-16 md:w-24 md:h-24 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-xl animate-float-reverse" />
          <div className="absolute bottom-32 left-1/4 w-24 h-24 md:w-40 md:h-40 bg-gradient-to-br from-cyan-400/10 to-blue-400/10 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute bottom-10 right-1/3 w-18 h-18 md:w-28 md:h-28 bg-gradient-to-br from-purple-400/15 to-blue-400/15 rounded-full blur-xl animate-float-reverse" />

          {/* New: Pulsing energy rings */}
          <div
            className="absolute top-1/4 right-1/4 w-32 h-32 md:w-48 md:h-48 border border-blue-400/20 rounded-full animate-ping"
            style={{ animationDuration: "4s" }}
          />
          <div
            className="absolute bottom-1/3 left-1/5 w-24 h-24 md:w-36 md:h-36 border border-purple-400/20 rounded-full animate-ping"
            style={{ animationDuration: "6s", animationDelay: "2s" }}
          />

          {/* Dynamic light rays */}
          <div className="absolute top-1/3 left-0 w-full h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent animate-pulse-slow" />
          <div
            className="absolute top-2/3 left-0 w-full h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent animate-pulse-slow"
            style={{ animationDelay: "1s" }}
          />
          <div
            className="absolute bottom-1/3 left-0 w-full h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent animate-pulse-slow"
            style={{ animationDelay: "2s" }}
          />

          {/* Enhanced floating particles with varied sizes */}
          <div className="absolute top-1/4 left-1/3 w-1.5 h-1.5 md:w-2 md:h-2 bg-blue-400/40 rounded-full animate-float-particle" />
          <div
            className="absolute top-3/4 right-1/4 w-1 h-1 md:w-1.5 md:h-1.5 bg-purple-400/40 rounded-full animate-float-particle"
            style={{ animationDelay: "1s" }}
          />
          <div
            className="absolute top-1/2 left-1/5 w-0.5 h-0.5 md:w-1 md:h-1 bg-cyan-300/50 rounded-full animate-float-particle"
            style={{ animationDelay: "3s" }}
          />
          <div
            className="absolute bottom-1/4 right-1/3 w-1.5 h-1.5 md:w-2 md:h-2 bg-purple-300/40 rounded-full animate-float-particle"
            style={{ animationDelay: "4s" }}
          />
          <div
            className="absolute top-1/6 right-1/5 w-1 h-1 bg-blue-300/50 rounded-full animate-float-particle"
            style={{ animationDelay: "2.5s" }}
          />
          <div
            className="absolute bottom-1/6 left-1/4 w-1 h-1 bg-cyan-400/40 rounded-full animate-float-particle"
            style={{ animationDelay: "5s" }}
          />

          {/* New: Geometric shapes */}
          <div className="absolute top-1/5 left-1/6 w-3 h-3 border border-blue-400/30 rotate-45 animate-spin-slow" />
          <div
            className="absolute bottom-1/5 right-1/6 w-4 h-4 border border-purple-400/30 animate-pulse"
            style={{ animationDelay: "1s" }}
          />
        </div>

        {/* Enhanced radial gradient overlay */}
        <div className="absolute inset-0 bg-gradient-radial from-transparent via-black/10 to-black/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 relative z-10 py-12 md:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 md:mb-20">
            <div
              className={`transition-all duration-1000 ${
                isRevealed
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-10"
              }`}
            >
              <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-8xl font-bold mb-6 md:mb-8 leading-tight">
                <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
                  THE BREAKTHROUGH
                </span>
              </h2>
              <div className="w-20 md:w-32 h-1 bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 mx-auto mb-6 md:mb-8 rounded-full" />
            </div>
          </div>

          <div className="mb-12 md:mb-20">
            <div className="relative">
              {/* Mobile-first vertical timeline */}
              <div className="md:hidden">
                <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-400/20 via-purple-400/40 to-blue-400/20 rounded-full" />

                <div className="space-y-8">
                  {breakthroughSteps.map((step, index) => {
                    const Icon = step.icon;
                    const isActive = activeStep === index;
                    const isPast =
                      breakthroughSteps.findIndex(
                        (s) => s.status === "current"
                      ) > index;
                    const isCurrent = step.status === "current";

                    return (
                      <div
                        key={index}
                        className="relative flex items-start pl-20"
                      >
                        {/* Mobile timeline node */}
                        <div className="absolute left-4 top-2">
                          <div
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                              isCurrent
                                ? "bg-gradient-to-r from-blue-500 to-purple-500 border-white/30 shadow-lg scale-110"
                                : isPast
                                ? "bg-blue-500/20 border-blue-400/50"
                                : "bg-white/5 border-white/20"
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 ${
                                isCurrent
                                  ? "text-white"
                                  : isPast
                                  ? "text-blue-400"
                                  : "text-gray-400"
                              }`}
                            />
                          </div>
                          {isCurrent && (
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-ping opacity-30" />
                          )}
                        </div>

                        {/* Mobile content card */}
                        <div
                          className={`flex-1 p-4 rounded-xl border transition-all duration-500 ${
                            isCurrent
                              ? "bg-gradient-to-br from-white/10 to-white/5 border-white/30 shadow-lg"
                              : "bg-white/[0.02] border-white/10"
                          }`}
                        >
                          <div className="text-xs font-bold text-blue-400 mb-1 tracking-wider">
                            {step.phase}
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2">
                            {step.title}
                          </h3>
                          <p className="text-gray-300 text-sm leading-relaxed">
                            {step.description}
                          </p>
                          {isCurrent && (
                            <div className="mt-2 flex items-center text-purple-400 font-semibold text-sm">
                              <span>Active Phase</span>
                              <ChevronRight className="w-3 h-3 ml-1 animate-pulse" />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Desktop timeline (hidden on mobile) */}
              <div className="hidden md:block">
                {/* Timeline line */}
                <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-blue-400/20 via-purple-400/40 to-blue-400/20 rounded-full" />

                <div className="space-y-16">
                  {breakthroughSteps.map((step, index) => {
                    const Icon = step.icon;
                    const isActive = activeStep === index;
                    const isPast =
                      breakthroughSteps.findIndex(
                        (s) => s.status === "current"
                      ) > index;
                    const isCurrent = step.status === "current";

                    return (
                      <div
                        key={index}
                        className={`relative flex items-center ${
                          index % 2 === 0 ? "flex-row" : "flex-row-reverse"
                        }`}
                      >
                        {/* Timeline node */}
                        <div className="absolute left-1/2 transform -translate-x-1/2 z-10">
                          <div
                            className={`w-16 h-16 rounded-full border-4 flex items-center justify-center transition-all duration-500 ${
                              isCurrent
                                ? "bg-gradient-to-r from-blue-500 to-purple-500 border-white/30 shadow-2xl scale-110"
                                : isPast
                                ? "bg-blue-500/20 border-blue-400/50"
                                : "bg-white/5 border-white/20"
                            }`}
                          >
                            <Icon
                              className={`w-8 h-8 ${
                                isCurrent
                                  ? "text-white"
                                  : isPast
                                  ? "text-blue-400"
                                  : "text-gray-400"
                              }`}
                            />
                          </div>
                          {isCurrent && (
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-ping opacity-30" />
                          )}
                        </div>

                        {/* Content card */}
                        <div
                          className={`w-5/12 ${
                            index % 2 === 0 ? "pr-16" : "pl-16"
                          }`}
                        >
                          <div
                            className={`p-8 rounded-2xl border transition-all duration-500 ${
                              isCurrent
                                ? "bg-gradient-to-br from-white/10 to-white/5 border-white/30 shadow-2xl"
                                : "bg-white/[0.02] border-white/10 hover:bg-white/[0.05] hover:border-white/20"
                            }`}
                          >
                            <div className="text-sm font-bold text-blue-400 mb-2 tracking-wider">
                              {step.phase}
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">
                              {step.title}
                            </h3>
                            <p className="text-gray-300 text-lg leading-relaxed">
                              {step.description}
                            </p>
                            {isCurrent && (
                              <div className="mt-4 flex items-center text-purple-400 font-semibold">
                                <span>Active Phase</span>
                                <ChevronRight className="w-4 h-4 ml-2 animate-pulse" />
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

          <div className="text-center mb-8 md:mb-12">
            <h3 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold mb-4 md:mb-8">
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
                Autonomous AI Ecosystem
              </span>
            </h3>
            <p className="text-base md:text-xl text-gray-300 max-w-4xl mx-auto leading-relaxed px-4">
              The world's first AI that doesn't just automate—it{" "}
              <span className="text-blue-400 font-semibold">thinks</span>,
              <span className="text-purple-400 font-semibold"> learns</span>,
              and
              <span className="text-cyan-400 font-semibold"> evolves</span> in
              real-time.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {capabilities.map((capability, index) => (
              <div key={index} className="group relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-cyan-500/20 to-purple-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-all duration-500" />
                <div className="relative p-6 md:p-8 bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm border border-white/10 rounded-2xl hover:border-white/30 transition-all duration-500 h-full">
                  <div className="text-center mb-4 md:mb-6">
                    <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
                      {capability.metric}
                    </div>
                    <div className="text-xs md:text-sm text-gray-400 uppercase tracking-wider">
                      {capability.unit}
                    </div>
                  </div>
                  <h4 className="text-lg md:text-xl font-bold text-white mb-3 md:mb-4 text-center">
                    {capability.title}
                  </h4>
                  <p className="text-gray-300 leading-relaxed text-center text-sm md:text-base">
                    {capability.description}
                  </p>

                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <ArrowRight className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes float-slow {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-20px) rotate(180deg);
          }
        }
        @keyframes float-reverse {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(20px) rotate(-180deg);
          }
        }
        @keyframes float-particle {
          0%,
          100% {
            transform: translateY(0px) translateX(0px);
            opacity: 0.3;
          }
          25% {
            transform: translateY(-10px) translateX(5px);
            opacity: 0.7;
          }
          50% {
            transform: translateY(-5px) translateX(-5px);
            opacity: 1;
          }
          75% {
            transform: translateY(5px) translateX(3px);
            opacity: 0.5;
          }
        }
        @keyframes pulse-slow {
          0%,
          100% {
            opacity: 0.2;
          }
          50% {
            opacity: 0.6;
          }
        }
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-float-slow {
          animation: float-slow 8s ease-in-out infinite;
        }
        .animate-float-reverse {
          animation: float-reverse 6s ease-in-out infinite;
        }
        .animate-float-particle {
          animation: float-particle 4s ease-in-out infinite;
        }
        .animate-pulse-slow {
          animation: pulse-slow 3s ease-in-out infinite;
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
      `}</style>
    </section>
  );
}
