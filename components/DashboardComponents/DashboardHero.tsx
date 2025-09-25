"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mail, Edit, Users, MessageCircle } from "lucide-react";
import { useUser } from "@clerk/nextjs";

interface DashboardHeroProps {
  stats?: {
    inbox?: { totalMessages: number; unreadMessages: number };
  };
  onCompose?: () => void;
  onViewInbox?: () => void;
}

export default function DashboardHero({ stats, onCompose, onViewInbox }: DashboardHeroProps) {
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress || "your account";
  const totalInbox = stats?.inbox?.totalMessages || 0;
  const unread = stats?.inbox?.unreadMessages || 0;

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-4xl mx-auto shadow-2xl border-0 bg-gradient-to-br from-primary/10 to-accent/10 backdrop-blur-sm">
        <CardHeader className="text-center space-y-6 pb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 rounded-full">
            <Mail className="h-5 w-5 text-primary" />
            <CardTitle className="text-2xl font-bold text-foreground">
              Welcome to Mailshift.ai, {email.split("@")[0]}!
            </CardTitle>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Your intelligent email dashboard is ready. Get an overview of your inbox and start managing your emails efficiently.
          </p>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 text-center">
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">{totalInbox}</div>
              <p className="text-sm text-muted-foreground">Total Messages</p>
              <Badge variant="secondary" className="mt-2">
                <Users className="h-3 w-3 mr-1" />
                Inbox Overview
              </Badge>
            </div>
            <div className="w-px h-16 bg-muted sm:block hidden" />
            <div className="space-y-2">
              <div className="text-4xl font-bold text-destructive">{unread}</div>
              <p className="text-sm text-muted-foreground">Unread Messages</p>
              <Badge variant="destructive" className="mt-2">
                <MessageCircle className="h-3 w-3 mr-1" />
                Needs Attention
              </Badge>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              className="w-full sm:w-auto shadow-lg hover:shadow-xl transition-all duration-300"
              onClick={onCompose}
            >
              <Edit className="h-4 w-4 mr-2" />
              Compose New Email
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto shadow-lg hover:shadow-xl transition-all duration-300"
              onClick={onViewInbox}
            >
              <Mail className="h-4 w-4 mr-2" />
              View Inbox
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}