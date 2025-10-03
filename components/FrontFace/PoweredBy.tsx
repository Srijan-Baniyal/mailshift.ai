"use client";

import { Code, Cpu, Brain, Shield, Globe, Sparkles, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

export default function PoweredByComponent() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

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
    const timer = setTimeout(() => setIsVisible(true), 300);
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 3000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  return (
    <section className="relative bg-black overflow-hidden py-20">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-gray-900/50 to-black" />

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] opacity-30" />
      </div>

      <div className="relative z-10 container mx-auto px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          
          {/* Header */}
          <div className={`text-center mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex justify-center mb-6 sm:mb-8">
              <HoverBorderGradient>
                <span className="text-white text-sm sm:text-base">
                  🗿 Powered By OpenAI
                </span>
              </HoverBorderGradient>
            </div>
            
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              Advanced AI Technology
            </h2>
            
            <p className="text-lg text-gray-300 max-w-3xl mx-auto leading-relaxed">
              Harnessing the most advanced AI models to deliver unprecedented intelligence and limitless possibilities.
            </p>
          </div>

          {/* Features Section */}
          <div className={`mb-16 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Interactive Feature Display */}
              <div className="relative order-2 lg:order-1">
                <div className="relative bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-8 shadow-2xl overflow-hidden">
                  <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[radial-gradient(closest-side,rgba(16,185,129,0.1),transparent)] rounded-full" />
                  <div className="text-center mb-8">
                    <div className="relative inline-block mb-6">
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
                            <Icon className="w-16 h-16 mx-auto text-white" />
                          </div>
                        );
                      })}
                      <div className="w-16 h-16 mx-auto"></div>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-4">
                      {features[activeFeature].title}
                    </h3>
                    <p className="text-gray-300 leading-relaxed">
                      {features[activeFeature].desc}
                    </p>
                  </div>

                  {/* Progress indicators */}
                  <div className="flex justify-center space-x-2">
                    {features.map((_, index) => (
                      <button
                      type="button"
                      title="Select Feature"
                        key={index}
                        onClick={() => setActiveFeature(index)}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                          activeFeature === index
                            ? "bg-white w-6"
                            : "bg-gray-600 hover:bg-gray-500"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Feature Cards */}
              <div className="grid grid-cols-2 gap-4 order-1 lg:order-2">
                {features.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={index}
                      onClick={() => setActiveFeature(index)}
                      className={`relative p-4 rounded-xl border cursor-pointer transition-all duration-300 hover:scale-105 overflow-hidden ${
                        activeFeature === index
                          ? "bg-gray-800/70 border-emerald-500/30 shadow-lg"
                          : "bg-gray-900/50 backdrop-blur-md border-gray-700/50 hover:border-emerald-500/30 hover:bg-gray-800/50"
                      }`}
                    >
                      <Icon className={`w-6 h-6 mb-3 transition-colors duration-300 ${
                        activeFeature === index ? "text-white" : "text-gray-400"
                      }`} />
                      <h4 className="font-semibold text-white text-sm mb-2">
                        {feature.title}
                      </h4>
                      <div className={`h-1 rounded-full transition-all duration-300 ${
                        activeFeature === index ? "bg-white w-full" : "bg-gray-600 w-0"
                      }`} />
                      <div className={`absolute -top-8 -right-8 w-24 h-24 bg-[radial-gradient(closest-side,rgba(16,185,129,0.1),transparent)] rounded-full transition-all duration-500 ${activeFeature === index ? 'opacity-100 scale-150' : 'opacity-0 scale-100 group-hover:opacity-100 group-hover:scale-125'}`} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Architecture Section */}
          <div className={`relative bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-8 lg:p-12 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} shadow-2xl overflow-hidden`}>
            <div className="absolute bottom-0 right-0 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-[radial-gradient(closest-side,rgba(16,185,129,0.1),transparent)] rounded-full" />
            <div className="text-center mb-12">
              <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Revolutionary Architecture
              </h3>
              <div className="w-20 h-1 bg-white mx-auto rounded-full" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {architecture.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className="text-center group">
                    <div className="relative mb-6">
                      <div className="w-16 h-16 mx-auto rounded-full border-2 border-gray-600 bg-gray-700/50 flex items-center justify-center transition-all duration-300 group-hover:border-white group-hover:scale-110 group-hover:bg-white/10">
                        <Icon className="w-8 h-8 text-white transition-transform duration-300 group-hover:scale-110" />
                      </div>
                    </div>
                    <h4 className="font-bold text-lg text-white mb-4 group-hover:text-white transition-colors duration-300">
                      {item.title}
                    </h4>
                    <p className="text-gray-300 leading-relaxed">
                      {item.desc}
                    </p>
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
