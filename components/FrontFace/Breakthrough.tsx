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
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

export default function Breakthrough() {
  const [activeStep, setActiveStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const breakthroughSteps = [
    {
      phase: "RECOGNITION",
      title: "Problem Identification",
      description: "Traditional systems failing at scale",
      icon: Target,
      status: "past",
    },
    {
      phase: "INNOVATION", 
      title: "Research & Development",
      description: "Years of AI development and testing",
      icon: Brain,
      status: "past",
    },
    {
      phase: "BREAKTHROUGH",
      title: "AI Revolution",
      description: "Self-evolving AI ecosystem achieved",
      icon: Sparkles,
      status: "current",
    },
    {
      phase: "TRANSFORMATION",
      title: "Industry Standard",
      description: "Widespread adoption and evolution",
      icon: Zap,
      status: "future",
    },
  ];

  const capabilities = [
    {
      title: "Lightning Processing",
      description: "Process complex decisions 1000x faster than traditional methods",
      metric: "1000x",
      unit: "Faster",
      icon: Zap,
    },
    {
      title: "Predictive Intelligence", 
      description: "Anticipate changes and needs before they happen",
      metric: "99.7%",
      unit: "Accuracy",
      icon: Brain,
    },
    {
      title: "Self-Optimization",
      description: "Continuously improve performance without intervention",
      metric: "24/7",
      unit: "Evolution",
      icon: Sparkles,
    },
  ];

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % breakthroughSteps.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative bg-black overflow-hidden py-20">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-gray-900/50 to-black" />

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] opacity-30" />
      </div>

      <div className="container mx-auto px-6 lg:px-8 relative z-10">
        <div className="max-w-6xl mx-auto">
          
          {/* Header */}
          <div className={`text-center mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex justify-center mb-6 sm:mb-8">
              <HoverBorderGradient>
                <span className="text-white text-sm sm:text-base">
                  💫 The Breakthrough We Needed 
                </span>
              </HoverBorderGradient>
            </div>
            
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              AI Revolution
            </h2>
            
            <div className="w-20 h-1 bg-white mx-auto mb-8 rounded-full" />
          </div>

          {/* Timeline */}
          <div className={`mb-16 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-1/2 transform -translate-x-1/2 w-0.5 h-full bg-gradient-to-b from-transparent via-gray-600 to-transparent rounded-full hidden md:block" />

              <div className="space-y-8 md:space-y-12">
                {breakthroughSteps.map((step, index) => {
                  const Icon = step.icon;
                  const isPast = breakthroughSteps.findIndex(s => s.status === "current") > index;
                  const isCurrent = step.status === "current";
                  const isFuture = step.status === "future";

                  return (
                    <div key={index} className={`relative flex items-center ${
                      index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                    } flex-col md:flex-row`}>
                      
                      {/* Timeline node */}
                      <div className="absolute left-1/2 transform -translate-x-1/2 z-10 hidden md:block">
                        <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                          isCurrent
                            ? "bg-white border-blue-400 shadow-lg shadow-blue-400/30 scale-110"
                            : isPast
                            ? "bg-gray-700 border-gray-600"
                            : "bg-gray-800 border-gray-700"
                        }`}>
                          <Icon className={`w-6 h-6 ${
                            isCurrent ? "text-blue-600" : isPast ? "text-gray-400" : "text-gray-500"
                          }`} />
                        </div>
                        {isCurrent && (
                          <div className="absolute inset-0 bg-blue-400 rounded-full animate-ping opacity-30" />
                        )}
                      </div>

                      {/* Content card */}
                      <div className={`w-full md:w-5/12 ${
                        index % 2 === 0 ? "md:pr-12" : "md:pl-12"
                      } mb-6 md:mb-0`}>
                        <div className={`relative p-6 rounded-xl border transition-all duration-500 overflow-hidden ${
                          isCurrent
                            ? "bg-gray-800/70 border-blue-500/30 shadow-lg scale-105"
                            : "bg-gray-900/50 backdrop-blur-md border-gray-700/50 hover:border-blue-500/30 hover:bg-gray-800/50"
                        }`}>
                          <div className={`absolute -top-12 -right-12 w-48 h-48 bg-[radial-gradient(closest-side,rgba(59,130,246,0.1),transparent)] rounded-full transition-all duration-500 ${isCurrent ? 'opacity-100 scale-150' : 'opacity-0 scale-100 group-hover:opacity-100 group-hover:scale-125'}`} />
                          
                          {/* Mobile icon */}
                          <div className="flex items-center mb-4 md:hidden">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-4 ${
                              isCurrent ? "bg-white" : isPast ? "bg-gray-600/50" : "bg-gray-700"
                            }`}>
                              <Icon className={`w-5 h-5 ${
                                isCurrent ? "text-black" : isPast ? "text-gray-300" : "text-gray-400"
                              }`} />
                            </div>
                            <div className="text-xs font-bold text-gray-300 tracking-wider">
                              {step.phase}
                            </div>
                          </div>

                          {/* Desktop phase label */}
                          <div className="text-xs font-bold text-gray-300 mb-2 tracking-wider hidden md:block">
                            {step.phase}
                          </div>
                          
                          <h3 className="text-xl font-bold text-white mb-3">
                            {step.title}
                          </h3>
                          <p className="text-gray-300 leading-relaxed">
                            {step.description}
                          </p>
                          
                          {isCurrent && (
                            <div className="flex items-center text-white font-medium mt-3">
                              <span className="text-sm">Current Phase</span>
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

          {/* Capabilities section */}
          <div className={`text-center mb-12 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
              AI Ecosystem Capabilities
            </h3>
            <p className="text-lg text-gray-300 max-w-3xl mx-auto leading-relaxed">
              Advanced AI that doesn't just automate—it thinks, learns, and evolves in real-time.
            </p>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            {capabilities.map((capability, index) => {
              const Icon = capability.icon;
              return (
                <div key={index} className="group">
                  <div className="relative p-6 bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-xl hover:border-blue-500/30 hover:bg-gray-800/50 transition-all duration-500 h-full shadow-2xl overflow-hidden">
                    <div className="absolute -top-12 -right-12 w-48 h-48 bg-[radial-gradient(closest-side,rgba(59,130,246,0.08),transparent)] rounded-full transition-all duration-500 opacity-0 group-hover:opacity-100 group-hover:scale-125" />
                    <div className="text-center mb-6">
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gray-700/50 mb-4 group-hover:scale-110 transition-transform duration-300">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-3xl font-bold text-white mb-2">
                        {capability.metric}
                      </div>
                      <div className="text-sm text-gray-400 uppercase tracking-wider">
                        {capability.unit}
                      </div>
                    </div>
                    <h4 className="text-lg font-bold text-white mb-3 text-center">
                      {capability.title}
                    </h4>
                    <p className="text-gray-300 leading-relaxed text-center">
                      {capability.description}
                    </p>
                  </div>
                </div>
              );
            })}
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
