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
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

export default function Feasibility() {
  const [activeValidation, setActiveValidation] = useState(0);
  const [activeTimeline, setActiveTimeline] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const validations = [
    {
      title: "OpenAI API Integration",
      status: "Deployed",
      color: "text-blue-400",
    },
    {
      title: "Scalable Infrastructure", 
      status: "Load Tested",
      color: "text-emerald-400",
    },
    {
      title: "Security Compliance",
      status: "Certified",
      color: "text-purple-400",
    },
  ];
  
  const timeline = [
    {
      phase: "Alpha Release",
      duration: "2 Weeks",
      color: "text-blue-400",
    },
    {
      phase: "Beta Testing",
      duration: "4 Weeks", 
      color: "text-emerald-400",
    },
    {
      phase: "Full Production",
      duration: "6 Weeks",
      color: "text-purple-400",
    },
  ];

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 300);
    
    const validationInterval = setInterval(() => {
      setActiveValidation((prev) => (prev + 1) % validations.length);
    }, 2000);

    const timelineInterval = setInterval(() => {
      setActiveTimeline((prev) => (prev + 1) % timeline.length);
    }, 2500);

    return () => {
      clearTimeout(timer);
      clearInterval(validationInterval);
      clearInterval(timelineInterval);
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
                     ✅ Proven Feasibility
                  </span>
                </HoverBorderGradient>
            </div>
            
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              Battle-Tested Solution
            </h2>
            
            <p className="text-lg text-gray-300 max-w-3xl mx-auto leading-relaxed">
              Not just a concept—a proven solution with measurable results and clear ROI.
            </p>
          </div>

          {/* Validation Cards */}
          <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            
            {/* Technical Validation Card */}
            <Card className="relative bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[radial-gradient(closest-side,rgba(59,130,246,0.1),transparent)] rounded-full" />
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-3 text-white">
                  <CheckCircle className="w-6 h-6 text-blue-400 flex-shrink-0" />
                  Technical Validation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {validations.map((validation, index) => (
                  <div
                    key={index}
                    className={`relative p-4 rounded-xl border transition-all duration-500 ${
                      activeValidation === index
                        ? "border-blue-500/30 bg-blue-950/30"
                        : "border-gray-700/50 bg-gray-800/30"
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">
                        {validation.title}
                      </span>
                      <Badge className={`${validation.color} bg-gray-700 border-0`}>
                        ✓ {validation.status}
                      </Badge>
                    </div>
                    {activeValidation === index && (
                      <div className="absolute inset-0 bg-blue-500/5 rounded-xl animate-pulse" />
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Launch Timeline Card */}
            <Card className="relative bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[radial-gradient(closest-side,rgba(168,85,247,0.1),transparent)] rounded-full" />
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-3 text-white">
                  <Rocket className="w-6 h-6 text-purple-400 flex-shrink-0" />
                  Launch Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {timeline.map((phase, index) => (
                  <div
                    key={index}
                    className={`relative p-4 rounded-xl border transition-all duration-500 ${
                      activeTimeline === index
                        ? "border-purple-500/30 bg-purple-950/30"
                        : "border-gray-700/50 bg-gray-800/30"
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">
                        {phase.phase}
                      </span>
                      <Badge className={`${phase.color} bg-gray-700 border-0`}>
                        {phase.duration}
                      </Badge>
                    </div>
                    {activeTimeline === index && (
                      <div className="absolute inset-0 bg-purple-500/5 rounded-xl animate-pulse" />
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* CTA Section */}
          <Card className={`relative bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl overflow-hidden transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} shadow-2xl`}>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-96 h-96 bg-[radial-gradient(closest-side,rgba(59,130,246,0.1),transparent)] rounded-full" />
            <CardHeader className="text-center">
              <CardTitle className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4 text-white leading-tight">
                Ready to Transform Your Workflow?
              </CardTitle>
              <CardDescription className="text-lg text-gray-300 max-w-3xl mx-auto leading-relaxed">
                Join the AI revolution before your competitors do. The future belongs to those who act now.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 pb-8">
              <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-lg sm:max-w-none mx-auto">
                <Button className="group bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 text-lg font-semibold rounded-xl transition-all duration-300 transform hover:scale-105">
                  <Rocket className="w-5 h-5 mr-3 group-hover:rotate-12 transition-transform duration-300" />
                  Get Started Free
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                </Button>
                <Button
                  variant="outline"
                  className="group border-2 border-gray-600 hover:border-gray-500 text-gray-300 hover:text-white px-8 py-4 text-lg font-semibold rounded-xl hover:bg-gray-800/50 transition-all duration-300 transform hover:scale-105"
                >
                  <Brain className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform duration-300" />
                  Watch Demo
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
