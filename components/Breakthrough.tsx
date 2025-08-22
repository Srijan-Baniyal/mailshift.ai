"use client";

import { CheckCircle, Lightbulb } from "lucide-react";

export default function Breakthrough() {
  return (
    <>
      <section className="py-32 bg-gradient-to-b from-gray-900/80 to-black/80 relative overflow-hidden z-10">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-20">
              <h2 className="font-serif text-5xl md:text-7xl font-bold mb-8">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  THE BREAKTHROUGH
                </span>
              </h2>
              <p className="text-2xl md:text-3xl text-gray-200 leading-relaxed max-w-5xl mx-auto">
                Introducing the world's first{" "}
                <span className="text-blue-400 font-bold">
                  Autonomous AI Ecosystem
                </span>{" "}
                that doesn't just automate—it{" "}
                <span className="font-bold text-green-400">
                  thinks, learns, and evolves
                </span>{" "}
                in real-time.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-16 items-center mb-20">
              <div className="space-y-8">
                <h3 className="font-serif text-4xl font-bold text-blue-400 mb-8">
                  Revolutionary Capabilities
                </h3>

                <div className="space-y-6">
                  <div className="flex items-start gap-4 p-6 glass-card rounded-xl">
                    <CheckCircle className="w-8 h-8 mt-1 flex-shrink-0 text-green-400" />
                    <div>
                      <h4 className="text-xl font-bold text-white mb-2">
                        Quantum-Speed Processing
                      </h4>
                      <p className="text-gray-300 text-lg">
                        Processes complex decisions 1000x faster than human
                        cognition
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-6 glass-card rounded-xl">
                    <CheckCircle className="w-8 h-8 mt-1 flex-shrink-0 text-green-400" />
                    <div>
                      <h4 className="text-xl font-bold text-white mb-2">
                        Predictive Intelligence
                      </h4>
                      <p className="text-gray-300 text-lg">
                        Anticipates market changes and customer needs before
                        they happen
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-6 glass-card rounded-xl">
                    <CheckCircle className="w-8 h-8 mt-1 flex-shrink-0 text-green-400" />
                    <div>
                      <h4 className="text-xl font-bold text-white mb-2">
                        Self-Optimizing Architecture
                      </h4>
                      <p className="text-gray-300 text-lg">
                        Continuously improves performance without human
                        intervention
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="">
                  <Lightbulb className="w-24 h-24 mx-auto mb-8 animate-float text-yellow-400" />
                  <h4 className="font-serif text-3xl font-bold mb-6 text-white">
                    Autonomous Decision Engine
                  </h4>
                  <p className="text-gray-300 text-lg leading-relaxed">
                    Our AI doesn't just follow rules—it creates them. It learns
                    from every interaction, adapts to new challenges, and makes
                    strategic decisions that drive exponential growth.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
