"use client";

import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Target } from "lucide-react";
import { Brain } from "lucide-react";
import { Users } from "lucide-react";

export default function ProblemComponent() {
  return (
    <>
      <section className="py-32 bg-gradient-to-b from-black/80 to-gray-900/80 relative z-10">
        <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 via-transparent to-red-500/10" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-20">
              <h2 className="font-serif text-5xl md:text-7xl font-bold mb-8 text-red-400">
                THE CRISIS
              </h2>
              <p className="text-2xl md:text-3xl text-gray-200 leading-relaxed max-w-4xl mx-auto">
                Businesses are{" "}
                <span className="text-red-400 font-bold">
                  hemorrhaging millions
                </span>{" "}
                due to outdated systems, while competitors with AI are{" "}
                <span className="text-red-400 font-bold">
                  dominating markets
                </span>
                .
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <Card className="glass-card border-destructive/20 hover:border-destructive/40 transition-all duration-500 transform hover:scale-105">
                <CardHeader className="text-center">
                  <Target className="w-16 h-16 text-destructive mx-auto mb-6" />
                  <CardTitle className="text-2xl text-destructive">
                    $50B Lost Annually
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90 text-lg leading-relaxed">
                    Manual processes and inefficient workflows are costing
                    businesses billions in lost productivity and missed
                    opportunities.
                  </p>
                </CardContent>
              </Card>

              <Card className="glass-card border-destructive/20 hover:border-destructive/40 transition-all duration-500 transform hover:scale-105">
                <CardHeader className="text-center">
                  <Brain className="w-16 h-16 text-destructive mx-auto mb-6" />
                  <CardTitle className="text-2xl text-destructive">
                    AI Adoption Crisis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90 text-lg leading-relaxed">
                    85% of companies fail at AI implementation, leaving them
                    vulnerable to disruption by AI-native competitors.
                  </p>
                </CardContent>
              </Card>

              <Card className="glass-card border-destructive/20 hover:border-destructive/40 transition-all duration-500 transform hover:scale-105">
                <CardHeader className="text-center">
                  <Users className="w-16 h-16 text-destructive mx-auto mb-6" />
                  <CardTitle className="text-2xl text-destructive">
                    Talent Exodus
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90 text-lg leading-relaxed">
                    Top talent is fleeing to AI-forward companies, leaving
                    traditional businesses struggling to innovate and compete.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
