"use client";

import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { ArrowRight, Mail, Zap, Users, TrendingUp } from "lucide-react";
import { BackgroundBeams } from "./ui/background-beams";

export default function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const stats = [
    {
      icon: Mail,
      value: "95%",
      label: "Email Processing",
      color: "text-blue-400",
    },
    {
      icon: Zap,
      value: "10x",
      label: "Faster Workflow",
      color: "text-emerald-400",
    },
    {
      icon: Users,
      value: "40%",
      label: "Time Saved",
      color: "text-purple-400",
    },
    {
      icon: TrendingUp,
      value: "98%",
      label: "User Satisfaction",
      color: "text-orange-400",
    },
  ];

  return (
    <section className="bg-black relative overflow-hidden">
      <BackgroundBeams />
      <div className="container mx-auto px-6 lg:px-8 relative">
        <div className="flex flex-col items-center justify-center min-h-screen text-center max-w-5xl mx-auto pb-20">
          {/* Badge */}
          <div
            className={`transition-all duration-1000 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-gray-800/50 border border-gray-600/30 text-gray-300 text-sm font-medium mb-12 backdrop-blur-sm">
              <span className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse" />
              Powered by OpenAI
            </div>
          </div>

          {/* Main heading */}
          <div
            className={`transition-all duration-1000 delay-200 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-8 leading-tight">
              From Inbox Chaos
              <br />
              <span className="text-blue-400">To Clarity</span>
            </h1>
          </div>

          {/* Subtitle */}
          <div
            className={`transition-all duration-1000 delay-400 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <p className="text-lg md:text-xl text-gray-300 mb-12 max-w-3xl leading-relaxed">
              Transform scattered email threads into clear, connected knowledge.
              Perfect for teams who need alignment without the chaos.
            </p>
          </div>

          {/* CTA Buttons */}
          <div
            className={`transition-all duration-1000 delay-600 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div className="flex flex-col sm:flex-row gap-4 mb-20">
              <Button
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 group"
              >
                Get Started Free
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-2 border-gray-600 hover:border-gray-500 text-gray-300 hover:text-white px-8 py-4 text-lg font-semibold rounded-xl hover:bg-gray-800/50 transition-all duration-300 backdrop-blur-sm"
              >
                Watch Demo
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div
            className={`transition-all duration-1000 delay-800 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-4xl mx-auto">
              {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <div key={index} className="text-center group">
                    {/* Circular progress indicator */}
                    <div className="relative w-20 h-20 mx-auto mb-4">
                      <svg
                        className="w-20 h-20 transform -rotate-90"
                        viewBox="0 0 80 80"
                      >
                        {/* Background circle */}
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          className="text-gray-700"
                        />
                        {/* Progress circle */}
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          strokeDasharray={`${2 * Math.PI * 32}`}
                          strokeDashoffset={`${
                            2 *
                            Math.PI *
                            32 *
                            (1 -
                              (stat.value.includes("%")
                                ? parseInt(stat.value) / 100
                                : stat.value.includes("x")
                                ? 0.8
                                : 0.9))
                          }`}
                          className={`${stat.color} transition-all duration-1000 ease-out`}
                          style={{
                            animationDelay: `${index * 200}ms`,
                            strokeLinecap: "round",
                          }}
                        />
                      </svg>
                      {/* Icon in center */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Icon className={`w-6 h-6 ${stat.color}`} />
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-white mb-1">
                      {stat.value}
                    </div>
                    <div className="text-sm text-gray-400 font-medium">
                      {stat.label}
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
