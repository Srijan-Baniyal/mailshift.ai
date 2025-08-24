"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Rocket, Brain, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

export default function Feasibility() {
  const [activeValidation, setActiveValidation] = useState(0);
  const [activeTimeline, setActiveTimeline] = useState(0);

  const validations = [
    {
      title: "OpenAI API Integration",
      status: "Deployed",
      color: "from-blue-500 to-purple-500",
    },
    {
      title: "Scalable Infrastructure",
      status: "Load Tested",
      color: "from-purple-500 to-blue-600",
    },
    {
      title: "Security Compliance",
      status: "Certified",
      color: "from-blue-600 to-purple-600",
    },
  ];
  const timeline = [
    {
      phase: "Alpha Release",
      duration: "2 Weeks",
      color: "from-blue-500 to-purple-500",
    },
    {
      phase: "Beta Testing",
      duration: "4 Weeks",
      color: "from-purple-500 to-blue-600",
    },
    {
      phase: "Full Production",
      duration: "6 Weeks",
      color: "from-blue-600 to-purple-600",
    },
  ];

  useEffect(() => {
    const validationInterval = setInterval(() => {
      setActiveValidation((prev) => (prev + 1) % validations.length);
    }, 2000);

    const timelineInterval = setInterval(() => {
      setActiveTimeline((prev) => (prev + 1) % timeline.length);
    }, 2500);

    return () => {
      clearInterval(validationInterval);
      clearInterval(timelineInterval);
    };
  }, []);

  return (
    <section className="relative min-h-screen bg-black overflow-hidden">
      <div className="absolute inset-0 opacity-20 md:opacity-30">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5" />

        <svg className="absolute inset-0 w-full h-full hidden sm:block">
          <defs>
            <pattern
              id="diagonal-lines"
              width="80"
              height="80"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0,80 L80,0"
                stroke="rgb(59, 130, 246)"
                strokeWidth="0.3"
                opacity="0.2"
              />
              <path
                d="M20,80 L80,20"
                stroke="rgb(147, 51, 234)"
                strokeWidth="0.2"
                opacity="0.15"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#diagonal-lines)" />
        </svg>

        <div className="absolute top-1/4 left-1/4 w-16 sm:w-32 h-16 sm:h-32 border border-blue-500/10 rotate-45 rounded-lg" />
        <div className="absolute bottom-1/3 right-1/4 w-12 sm:w-24 h-12 sm:h-24 border border-purple-500/10 rotate-12 rounded-lg" />
        <div className="absolute top-2/3 left-1/3 w-8 sm:w-16 h-8 sm:h-16 border border-blue-400/10 -rotate-12 rounded-lg" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 py-16 sm:py-24 md:py-32">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-8xl font-bold mb-6 sm:mb-8 bg-gradient-to-r from-blue-400 via-purple-500 to-blue-600 bg-clip-text text-transparent leading-tight">
              PROVEN FEASIBLE
            </h2>
            <p className="text-lg sm:text-xl md:text-2xl text-gray-300 leading-relaxed max-w-4xl mx-auto px-2">
              Not just a concept—a{" "}
              <span className="font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                battle-tested solution
              </span>{" "}
              with measurable results and clear ROI.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 md:gap-12 mb-12 sm:mb-16">
            {/* Technical Validation Card */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl blur-lg group-hover:blur-xl transition-all duration-500" />
              <Card className="relative bg-black/40 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
                <CardHeader className="pb-3 sm:pb-4">
                  <CardTitle className="text-xl sm:text-2xl md:text-3xl flex items-center gap-3 sm:gap-4 text-white">
                    <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-blue-400 flex-shrink-0" />
                    Technical Validation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  {validations.map((validation, index) => (
                    <div
                      key={index}
                      className={`relative p-3 sm:p-4 rounded-xl border transition-all duration-500 ${
                        activeValidation === index
                          ? "border-blue-400/50 bg-gradient-to-r from-blue-500/10 to-purple-500/10"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-0">
                        <span className="text-gray-300 text-base sm:text-lg">
                          {validation.title}
                        </span>
                        <Badge
                          className={`bg-gradient-to-r ${validation.color} text-white border-0 text-xs sm:text-sm self-start sm:self-auto`}
                        >
                          ✓ {validation.status}
                        </Badge>
                      </div>
                      {activeValidation === index && (
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-xl animate-pulse" />
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Launch Timeline Card */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-2xl blur-lg group-hover:blur-xl transition-all duration-500" />
              <Card className="relative bg-black/40 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
                <CardHeader className="pb-3 sm:pb-4">
                  <CardTitle className="text-xl sm:text-2xl md:text-3xl flex items-center gap-3 sm:gap-4 text-white">
                    <Rocket className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-purple-400 flex-shrink-0" />
                    Launch Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  {timeline.map((phase, index) => (
                    <div
                      key={index}
                      className={`relative p-3 sm:p-4 rounded-xl border transition-all duration-500 ${
                        activeTimeline === index
                          ? "border-purple-400/50 bg-gradient-to-r from-purple-500/10 to-blue-500/10"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-0">
                        <span className="text-gray-300 text-base sm:text-lg">
                          {phase.phase}
                        </span>
                        <Badge
                          className={`bg-gradient-to-r ${phase.color} text-white border-0 text-xs sm:text-sm self-start sm:self-auto`}
                        >
                          {phase.duration}
                        </Badge>
                      </div>
                      {activeTimeline === index && (
                        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-blue-500/5 rounded-xl animate-pulse" />
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/15 to-purple-500/15 rounded-2xl sm:rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-700" />
            <Card className="relative bg-black/50 backdrop-blur-sm border border-white/20 rounded-2xl sm:rounded-3xl overflow-hidden">
              <CardHeader className="text-center pb-3 sm:pb-4 px-4 sm:px-6">
                <CardTitle className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent leading-tight">
                  Ready to Dominate Your Market?
                </CardTitle>
                <CardDescription className="text-base sm:text-lg md:text-xl lg:text-2xl text-gray-300 max-w-3xl mx-auto leading-relaxed">
                  Join the AI revolution before your competitors do. The future
                  belongs to those who act now.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 sm:pt-8 pb-8 sm:pb-12 px-4 sm:px-6">
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center max-w-lg sm:max-w-none mx-auto">
                  <Button className="group relative px-6 sm:px-8 md:px-12 py-4 sm:py-5 md:py-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white text-base sm:text-lg md:text-xl font-semibold rounded-xl sm:rounded-2xl border-0 transition-all duration-300 transform hover:scale-105 w-full sm:w-auto">
                    <Rocket className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 group-hover:rotate-12 transition-transform duration-300" />
                    Launch Revolution
                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                  </Button>
                  <Button
                    variant="outline"
                    className="group px-6 sm:px-8 md:px-12 py-4 sm:py-5 md:py-6 bg-transparent border-2 border-white/20 hover:border-blue-400/50 text-white text-base sm:text-lg md:text-xl font-semibold rounded-xl sm:rounded-2xl backdrop-blur-sm hover:bg-white/5 transition-all duration-300 transform hover:scale-105 w-full sm:w-auto"
                  >
                    <Brain className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 group-hover:scale-110 transition-transform duration-300" />
                    See Live Demo
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
