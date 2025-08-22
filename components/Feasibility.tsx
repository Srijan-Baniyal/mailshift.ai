"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Rocket, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Feasibility() {
  return (
    <>
      <section className="py-32 bg-gradient-to-b from-gray-900/80 to-black/80 relative z-10">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-20">
              <h2 className="font-serif text-5xl md:text-7xl font-bold mb-8">
                <span className="bg-gradient-to-r from-secondary to-accent bg-clip-text">
                  PROVEN FEASIBLE
                </span>
              </h2>
              <p className="text-2xl md:text-3xl text-foreground leading-relaxed">
                Not just a concept—a{" "}
                <span className="font-bold text-primary">
                  battle-tested solution
                </span>{" "}
                with
                <span className="font-bold"> measurable results</span> and clear
                ROI.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-12 mb-16">
              <Card>
                <CardHeader>
                  <CardTitle className="text-3xl flex items-center gap-4">
                    <CheckCircle className="w-10 h-10 text-primary" />
                    Technical Validation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex justify-between items-center p-4 bg-secondary/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      OpenAI API Integration
                    </span>
                    <Badge variant="secondary" className="text-lg px-4 py-2">
                      ✓ Deployed
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-primary/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      Scalable Infrastructure
                    </span>
                    <Badge variant="secondary" className="text-lg px-4 py-2">
                      ✓ Load Tested
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-accent/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      Security Compliance
                    </span>
                    <Badge variant="secondary" className="text-lg px-4 py-2">
                      ✓ Certified
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-3xl flex items-center gap-4">
                    <Rocket className="w-10 h-10 text-primary" />
                    Launch Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex justify-between items-center p-4 bg-primary/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      Alpha Release
                    </span>
                    <Badge className="text-lg px-4 py-2 bg-primary">
                      2 Weeks
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-secondary/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      Beta Testing
                    </span>
                    <Badge className="text-lg px-4 py-2 bg-secondary text-primary">
                      4 Weeks
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-accent/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      Full Production
                    </span>
                    <Badge className="text-lg px-4 py-2 bg-accent text-primary">
                      6 Weeks
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-4xl text-primary mb-6">
                  Ready to Dominate Your Market?
                </CardTitle>
                <CardDescription className="text-2xl text-foreground">
                  Join the AI revolution before your competitors do. The future
                  belongs to those who act now.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-8">
                <div className="flex flex-col sm:flex-row gap-6 justify-center">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="px-16 py-8 bg-gradient-to-r from-primary via-secondary to-accent hover:from-accent hover:to-primary transition-all duration-500 transform hover:scale-110 font-semibold text-xl border-primary rounded-3xl shadow-xl bg-transparent"
                  >
                    <Rocket className="w-8 h-8 mr-4" />
                    Launch Revolution
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="text-2xl px-16 py-8 glass-card hover:bg-primary/20 transition-all duration-500 transform hover:scale-110 bg-transparent rounded-4xl"
                  >
                    <Brain className="w-8 h-8 mr-4" />
                    See Live Demo
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
