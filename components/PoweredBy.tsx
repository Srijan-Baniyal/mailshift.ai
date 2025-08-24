"use client";

import { Code, Cpu, Brain, Shield, Globe, Sparkles, Zap } from "lucide-react";
import { useState, useEffect } from "react";

export default function PoweredByComponent() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);

  const features = [
    {
      icon: Code,
      title: "GPT-4 Turbo",
      desc: "128K context window for complex reasoning and multi-step problem solving",
    },
    {
      icon: Cpu,
      title: "Function Calling",
      desc: "Structured API interactions with 99.9% reliability and real-time execution",
    },
    {
      icon: Brain,
      title: "Vector Embeddings",
      desc: "Semantic understanding across millions of data points with instant retrieval",
    },
    {
      icon: Zap,
      title: "Streaming API",
      desc: "Real-time responses with sub-second latency for instant user feedback",
    },
  ];

  const architecture = [
    {
      icon: Shield,
      title: "Secure Processing",
      desc: "Enterprise-grade security with end-to-end encryption and zero-trust architecture",
    },
    {
      icon: Globe,
      title: "Global Scale",
      desc: "Distributed processing across 50+ data centers for lightning-fast global response",
    },
    {
      icon: Sparkles,
      title: "Adaptive Learning",
      desc: "Continuous model fine-tuning based on real-world performance and feedback",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-screen bg-black overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 via-purple-900/10 to-black"></div>
        <div className="grid-lines opacity-10 md:opacity-20"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent transform rotate-12 origin-left"></div>
          <div className="absolute bottom-0 right-0 w-full h-px bg-gradient-to-r from-transparent via-purple-500/20 to-transparent transform -rotate-12 origin-right"></div>
        </div>
      </div>

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-4 md:left-10 w-16 md:w-32 h-16 md:h-32 border border-blue-500/20 rounded-full animate-float-slow"></div>
        <div className="absolute top-40 right-4 md:right-20 w-12 md:w-24 h-12 md:h-24 border border-purple-500/20 rotate-45 animate-float-reverse"></div>
        <div className="absolute bottom-32 left-1/4 w-8 md:w-16 h-8 md:h-16 border border-blue-400/20 rounded-full animate-pulse"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8 md:mb-20">
            <div className="relative inline-block">
              <h2 className="font-serif text-3xl sm:text-4xl md:text-6xl lg:text-8xl font-bold mb-4 md:mb-8 relative leading-tight">
                <span className="bg-gradient-to-r from-blue-400 via-purple-500 to-blue-600 bg-clip-text text-transparent">
                  POWERED BY
                </span>
                <br />
                <span className="bg-gradient-to-r from-purple-400 via-blue-500 to-purple-600 bg-clip-text text-transparent relative">
                  OPENAI
                </span>
              </h2>
            </div>
            <p className="text-sm sm:text-base md:text-xl lg:text-2xl text-gray-300 leading-relaxed max-w-4xl mx-auto px-2">
              Harnessing the most advanced AI models on Earth to deliver
              <span className="text-blue-400 font-semibold">
                {" "}
                unprecedented intelligence
              </span>{" "}
              and
              <span className="text-purple-400 font-semibold">
                {" "}
                limitless possibilities
              </span>
              .
            </p>
          </div>

          <div className="mb-8 md:mb-20">
            <div className="flex flex-col lg:grid lg:grid-cols-2 gap-6 md:gap-12 items-center">
              {/* Interactive Feature Display */}
              <div className="relative w-full order-2 lg:order-1">
                <div className="glass-card p-4 md:p-8 rounded-2xl border border-white/10 backdrop-blur-sm bg-white/5">
                  <div className="text-center mb-4 md:mb-8">
                    <div className="relative inline-block">
                      {features.map((feature, index) => {
                        const Icon = feature.icon;
                        return (
                          <div
                            key={index}
                            className={`absolute inset-0 transition-all duration-700 ${
                              activeFeature === index
                                ? "opacity-100 scale-100 rotate-0"
                                : "opacity-0 scale-75 rotate-12"
                            }`}
                          >
                            <Icon className="w-12 md:w-20 h-12 md:h-20 mx-auto text-blue-400 mb-2 md:mb-4" />
                          </div>
                        );
                      })}
                      <div className="w-12 md:w-20 h-12 md:h-20 mx-auto mb-2 md:mb-4"></div>
                    </div>
                    <h3 className="text-lg md:text-2xl font-bold text-white mb-2 md:mb-4">
                      {features[activeFeature].title}
                    </h3>
                    <p className="text-gray-300 text-sm md:text-lg px-2">
                      {features[activeFeature].desc}
                    </p>
                  </div>

                  {/* Progress indicators */}
                  <div className="flex justify-center space-x-2">
                    {features.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setActiveFeature(index)}
                        className={`w-3 h-3 rounded-full transition-all duration-300 ${
                          activeFeature === index
                            ? "bg-blue-400 scale-125"
                            : "bg-gray-600 hover:bg-gray-500"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 w-full order-1 lg:order-2">
                {features.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={index}
                      onMouseEnter={() => setHoveredCard(index)}
                      onMouseLeave={() => setHoveredCard(null)}
                      onClick={() => setActiveFeature(index)}
                      className={`glass-card p-4 md:p-6 rounded-xl border border-white/10 backdrop-blur-sm bg-white/5 cursor-pointer transition-all duration-300 hover:scale-105 hover:bg-white/10 ${
                        activeFeature === index
                          ? "ring-2 ring-blue-400/50 bg-blue-500/10"
                          : ""
                      }`}
                    >
                      <Icon
                        className={`w-6 md:w-8 h-6 md:h-8 mb-2 md:mb-3 transition-colors duration-300 ${
                          activeFeature === index
                            ? "text-blue-400"
                            : "text-gray-400"
                        }`}
                      />
                      <h4 className="font-semibold text-white text-xs md:text-sm mb-2">
                        {feature.title}
                      </h4>
                      <div
                        className={`h-1 rounded-full transition-all duration-300 ${
                          activeFeature === index
                            ? "bg-blue-400 w-full"
                            : "bg-gray-600 w-0"
                        }`}
                      ></div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="glass-card p-4 md:p-8 lg:p-12 rounded-2xl border border-white/10 backdrop-blur-sm bg-white/5">
            <div className="text-center mb-6 md:mb-12">
              <h3 className="font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-2 md:mb-4">
                <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                  Revolutionary Architecture
                </span>
              </h3>
              <div className="w-16 md:w-24 h-1 bg-gradient-to-r from-blue-400 to-purple-500 mx-auto rounded-full"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              {architecture.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div
                    key={index}
                    className="text-center group"
                    onMouseEnter={() => setHoveredCard(index + 10)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    <div className="relative mb-4 md:mb-6">
                      <div
                        className={`w-16 md:w-20 h-16 md:h-20 mx-auto rounded-full border-2 border-blue-400/30 flex items-center justify-center transition-all duration-300 group-hover:border-blue-400 group-hover:scale-110 ${
                          hoveredCard === index + 10
                            ? "bg-blue-500/20"
                            : "bg-white/5"
                        }`}
                      >
                        <Icon className="w-8 md:w-10 h-8 md:h-10 text-blue-400 transition-transform duration-300 group-hover:scale-110" />
                      </div>
                      {hoveredCard === index + 10 && (
                        <div className="absolute inset-0 rounded-full bg-blue-400/20 blur-xl animate-pulse"></div>
                      )}
                    </div>
                    <h4 className="font-bold text-lg md:text-xl text-white mb-2 md:mb-4 group-hover:text-blue-400 transition-colors duration-300">
                      {item.title}
                    </h4>
                    <p className="text-gray-300 text-sm md:text-base leading-relaxed px-2">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .grid-lines {
          background-image: linear-gradient(
              rgba(59, 130, 246, 0.08) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(59, 130, 246, 0.08) 1px,
              transparent 1px
            );
          background-size: 20px 20px;
          animation: grid-move 25s linear infinite;
        }

        @media (min-width: 768px) {
          .grid-lines {
            background-size: 40px 40px;
          }
        }

        @keyframes grid-move {
          0% {
            transform: translate(0, 0);
          }
          100% {
            transform: translate(40px, 40px);
          }
        }

        .animate-float-slow {
          animation: float-slow 6s ease-in-out infinite;
        }

        .animate-float-reverse {
          animation: float-reverse 8s ease-in-out infinite;
        }

        @keyframes float-slow {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-10px) rotate(180deg);
          }
        }

        @media (min-width: 768px) {
          @keyframes float-slow {
            0%,
            100% {
              transform: translateY(0px) rotate(0deg);
            }
            50% {
              transform: translateY(-20px) rotate(180deg);
            }
          }
        }

        @keyframes float-reverse {
          0%,
          100% {
            transform: translateY(0px) rotate(45deg);
          }
          50% {
            transform: translateY(10px) rotate(225deg);
          }
        }

        @media (min-width: 768px) {
          @keyframes float-reverse {
            0%,
            100% {
              transform: translateY(0px) rotate(45deg);
            }
            50% {
              transform: translateY(20px) rotate(225deg);
            }
          }
        }
      `}</style>
    </section>
  );
}
