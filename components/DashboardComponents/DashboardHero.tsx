"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mail, Edit, Users, MessageCircle, Sparkles } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

interface DashboardHeroProps {
  stats?: {
    inbox?: { totalMessages: number; unreadMessages: number };
  };
  onCompose?: () => void;
  onViewInbox?: () => void;
}

/**
 * Count-up animation hook
 */
function useCountUp(end: number, duration: number = 1000) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      setCount(Math.floor(progress * end));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration]);

  return count;
}

export default function DashboardHero({ stats, onCompose, onViewInbox }: DashboardHeroProps) {
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress || "your account";
  const firstName = user?.firstName || email.split("@")[0];
  
  const totalInbox = stats?.inbox?.totalMessages || 0;
  const unread = stats?.inbox?.unreadMessages || 0;

  // Animated counts
  const animatedTotal = useCountUp(totalInbox, 1500);
  const animatedUnread = useCountUp(unread, 1500);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12 fade-in-scale">
      <Card className="w-full max-w-4xl mx-auto shadow-elevated hover-lift glass-card border border-white/20">
        <CardHeader className="text-center space-y-6 pb-8">
          {/* Animated welcome badge */}
          <div className="inline-flex items-center gap-3 px-6 py-3 glass rounded-full hover-glow">
            <Mail className="h-6 w-6 text-primary floating" />
            <CardTitle className="text-2xl sm:text-3xl font-bold text-foreground">
              Welcome to <span className="text-gradient">MailShift.ai</span>, {firstName}!
            </CardTitle>
            <Sparkles className="h-5 w-5 text-accent animate-pulse" />
          </div>
          
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Your intelligent email dashboard is ready. Get an overview of your inbox and start managing your emails with AI-powered insights.
          </p>
        </CardHeader>

        <CardContent className="space-y-8">
          {/* Stats Cards with animations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Total Messages Card */}
            <Card className="glass-card border-primary/20 hover-lift hover-glow card-interactive">
              <CardContent className="pt-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-2">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <div className="text-5xl font-bold text-primary count-up">
                    {animatedTotal}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 font-medium">
                    Total Messages
                  </p>
                </div>
                <Badge variant="secondary" className="mt-3 shadow-sm">
                  <Users className="h-3 w-3 mr-1" />
                  Inbox Overview
                </Badge>
              </CardContent>
            </Card>

            {/* Unread Messages Card */}
            <Card className="glass-card border-destructive/20 hover-lift hover-glow card-interactive">
              <CardContent className="pt-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 mb-2">
                  <MessageCircle className="h-8 w-8 text-destructive pulse-glow" />
                </div>
                <div>
                  <div className="text-5xl font-bold text-destructive count-up">
                    {animatedUnread}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 font-medium">
                    Unread Messages
                  </p>
                </div>
                <Badge variant="destructive" className="mt-3 shadow-sm pulse-glow">
                  <MessageCircle className="h-3 w-3 mr-1" />
                  Needs Attention
                </Badge>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Button
              size="lg"
              className="w-full sm:w-auto shadow-primary hover-lift hover-scale group"
              onClick={onCompose}
            >
              <Edit className="h-4 w-4 mr-2 group-hover:rotate-12 transition-transform" />
              Compose New Email
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto glass border-primary/30 hover-lift hover-scale group"
              onClick={onViewInbox}
            >
              <Mail className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
              View Inbox
            </Button>
          </div>

          {/* Optional: Quick stats */}
          {unread > 0 && (
            <div className="text-center pt-4">
              <p className="text-sm text-muted-foreground">
                You have{" "}
                <span className="font-semibold status-warning">
                  {unread} unread message{unread !== 1 ? "s" : ""}
                </span>{" "}
                waiting for your attention
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}