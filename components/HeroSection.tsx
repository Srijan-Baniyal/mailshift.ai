import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  Lightbulb,
  Cpu,
  Target,
  Zap,
  Brain,
  Code,
  Users,
  Sparkles,
  Rocket,
  Shield,
  Globe,
} from "lucide-react";

export default function HeroSection() {
  return (
    <div className="min-h-screen w-full bg-black relative">
      {/* Black Basic Grid Background */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: "#000000",
          backgroundImage: `
            linear-gradient(to right, rgba(75, 85, 99, 0.4) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(75, 85, 99, 0.4) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      <section className="min-h-screen flex items-center justify-center relative z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-transparent to-black/50" />

        {/* Floating particles effect */}
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary rounded-full animate-float opacity-60"
            style={{ animationDelay: "0s" }}
          />
          <div
            className="absolute top-1/3 right-1/3 w-1 h-1 bg-secondary rounded-full animate-float opacity-40"
            style={{ animationDelay: "1s" }}
          />
          <div
            className="absolute bottom-1/4 left-1/3 w-3 h-3 bg-accent rounded-full animate-float opacity-50"
            style={{ animationDelay: "2s" }}
          />
          <div
            className="absolute top-1/2 right-1/4 w-1.5 h-1.5 bg-primary rounded-full animate-float opacity-70"
            style={{ animationDelay: "0.5s" }}
          />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto text-center">
            <Badge variant="default" className="">
              <Sparkles className="w-5 h-5 mr-2" />
              Powered by OpenAI Revolution
            </Badge>

            <h1 className="font-serif text-6xl md:text-8xl lg:text-9xl font-bold mb-8 leading-none">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                THE FUTURE
              </span>
              <br />
              <span className="text-white">IS NOW</span>
            </h1>

            <p className="text-2xl md:text-3xl text-gray-200 mb-12 max-w-4xl mx-auto leading-relaxed font-light">
              Witness the most{" "}
              <span className="text-blue-400 font-semibold">
                revolutionary AI breakthrough
              </span>{" "}
              that will
              <span className="font-semibold text-white">
                {" "}
                transform entire industries
              </span>{" "}
              and redefine what's possible.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center mb-16">
              <Button
                size="lg"
                className="text-xl px-12 py-8 bg-gradient-to-r from-primary to-accent hover:from-accent hover:to-primary transition-all duration-500 transform hover:scale-105 animate-pulse-glow"
              >
                <Rocket className="w-6 h-6 mr-3" />
                Experience the Revolution
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="text-xl px-12 py-8 glass-card hover:bg-primary/10 transition-all duration-500 transform hover:scale-105 bg-transparent"
              >
                <Brain className="w-6 h-6 mr-3" />
                See the Technology
              </Button>
            </div>

            {/* Stats showcase */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "0s" }}
              >
                <div className="text-4xl font-bold text-blue-400 mb-2">
                  99.9%
                </div>
                <div className="text-sm text-gray-300">Accuracy Rate</div>
              </div>
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "0.5s" }}
              >
                <div className="text-4xl font-bold mb-2 text-white">10x</div>
                <div className="text-sm text-gray-300">Faster Processing</div>
              </div>
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "1s" }}
              >
                <div className="text-4xl font-bold mb-2 text-green-400">
                  $2M+
                </div>
                <div className="text-sm text-gray-300">Cost Savings</div>
              </div>
              <div
                className="glass-card p-6 rounded-xl animate-float"
                style={{ animationDelay: "1.5s" }}
              >
                <div className="text-4xl font-bold text-purple-400 mb-2">
                  24/7
                </div>
                <div className="text-sm text-gray-300">Autonomous</div>
              </div>
            </div>
          </div>
        </div>
      </section>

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
                    className="w-16 h-16 mx-auto mb-6 animate-float text-black"
                    style={{ animationDelay: "0.5s" }}
                  />
                  <CardTitle className="text-xl text-black">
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
                    className="w-16 h-16 mx-auto mb-6 animate-float text-black"
                    style={{ animationDelay: "1s" }}
                  />
                  <CardTitle className="text-xl text-black">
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
                    <Shield className="w-16 h-16 mx-auto animate-float text-black" />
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
                <span className="font-bold text-black">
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
                    <CheckCircle className="w-10 h-10 text-black" />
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
                    <Rocket className="w-10 h-10 text-black" />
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
                    <Badge className="text-lg px-4 py-2 bg-secondary text-black">
                      4 Weeks
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-accent/10 rounded-lg">
                    <span className="text-foreground text-lg">
                      Full Production
                    </span>
                    <Badge className="text-lg px-4 py-2 bg-accent text-black">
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
                    className="px-16 py-8 bg-gradient-to-r from-primary via-secondary to-accent hover:from-accent hover:to-primary transition-all duration-500 transform hover:scale-110 font-semibold text-xl border-black rounded-3xl shadow-xl bg-transparent"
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

      <footer className="bg-gradient-to-r from-blue-600/90 via-purple-600/90 to-pink-600/90 py-20 text-white relative z-10">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h3 className="font-serif text-4xl font-bold mb-6">
              The Future Starts Now
            </h3>
            <p className="text-xl mb-12 text-white">
              Don't just witness the revolution—lead it. Transform your business
              with the power of advanced AI.
            </p>
            <div className="flex justify-center gap-12 text-lg">
              <a
                href="#"
                className="hover:text-yellow-300 transition-colors font-semibold text-white"
              >
                Contact Revolution Team
              </a>
              <a
                href="#"
                className="hover:text-yellow-300 transition-colors font-semibold text-white"
              >
                Technical Documentation
              </a>
              <a
                href="#"
                className="hover:text-yellow-300 transition-colors font-semibold text-white"
              >
                Live Demo Access
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
