"use client";

import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Code, Cpu, Brain, Shield, Globe, Sparkles, Zap } from "lucide-react";

export default function PoweredBy() {
  return (
    <>
      <section className="py-32 bg-gradient-to-b from-black/80 to-gray-900/80 relative z-10">
        <div className="container mx-auto px-4">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-20">
              <h2 className="font-serif text-5xl md:text-7xl font-bold mb-8">
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text">
                  POWERED BY OPENAI
                </span>
              </h2>
              <p className="text-2xl md:text-3xl text-foreground leading-relaxed max-w-5xl mx-auto">
                Harnessing the most advanced AI models on Earth to deliver
                <span className="text-primary font-bold">
                  {" "}
                  unprecedented intelligence
                </span>{" "}
                and
                <span className="font-bold"> limitless possibilities</span>.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
              <Card>
                <CardHeader>
                  <Code className="w-16 h-16 text-primary mx-auto mb-6 animate-float" />
                  <CardTitle className="text-xl text-primary">
                    GPT-4 Turbo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90">
                    128K context window for complex reasoning and multi-step
                    problem solving
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Cpu
                    className="w-16 h-16 mx-auto mb-6 animate-float text-primary"
                    style={{ animationDelay: "0.5s" }}
                  />
                  <CardTitle className="text-xl text-primary">
                    Function Calling
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90">
                    Structured API interactions with 99.9% reliability and
                    real-time execution
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Brain
                    className="w-16 h-16 mx-auto mb-6 animate-float text-primary"
                    style={{ animationDelay: "1s" }}
                  />
                  <CardTitle className="text-xl text-primary">
                    Vector Embeddings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90">
                    Semantic understanding across millions of data points with
                    instant retrieval
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Zap
                    className="w-16 h-16 text-primary mx-auto mb-6 animate-float"
                    style={{ animationDelay: "1.5s" }}
                  />
                  <CardTitle className="text-xl text-primary">
                    Streaming API
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90">
                    Real-time responses with sub-second latency for instant user
                    feedback
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="text-center">
                <CardTitle className="font-serif text-4xl text-primary mb-8">
                  Revolutionary Architecture
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-12 text-center">
                  <div className="space-y-4">
                    <Shield className="w-16 h-16 mx-auto animate-float text-primary" />
                    <h4 className="font-bold text-2xl text-foreground">
                      Secure Processing
                    </h4>
                    <p className="text-foreground/80 text-lg">
                      Enterprise-grade security with end-to-end encryption and
                      zero-trust architecture
                    </p>
                  </div>
                  <div className="space-y-4">
                    <Globe
                      className="w-16 h-16 mx-auto animate-float"
                      style={{ animationDelay: "0.5s" }}
                    />
                    <h4 className="font-bold text-2xl text-foreground">
                      Global Scale
                    </h4>
                    <p className="text-foreground/80 text-lg">
                      Distributed processing across 50+ data centers for
                      lightning-fast global response
                    </p>
                  </div>
                  <div className="space-y-4">
                    <Sparkles
                      className="w-16 h-16 text-primary mx-auto animate-float"
                      style={{ animationDelay: "1s" }}
                    />
                    <h4 className="font-bold text-2xl text-foreground">
                      Adaptive Learning
                    </h4>
                    <p className="text-foreground/80 text-lg">
                      Continuous model fine-tuning based on real-world
                      performance and feedback
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
