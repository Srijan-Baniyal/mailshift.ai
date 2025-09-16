"use client";

import {
  useGmailStats,
  useEmailThreads,
  useSentThreads,
  useTrashThreads,
  useSpamThreads,
} from "@/lib/EmailUtilities/queries";
import { useAuth, useUser } from "@clerk/nextjs";
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import EmailComposer from "@/components/DashboardComponents/EmailComposer";
import EmailDashboard from "@/components/DashboardComponents/EmailDashboard";
import DashboardNavbar from "@/components/DashboardComponents/DashboardNavbar";
import AIDashboard from "@/components/AiComponents/aiDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Sparkles } from "lucide-react";
import EmailCategories from "@/components/DashboardComponents/EmailCategories";

export default function Dashboard({
  activeTab = "inbox",
}: {
  activeTab?: string;
}) {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const [submittedSearch, setSubmittedSearch] = useState("in:inbox");
  const [isFullscreenComposerOpen, setIsFullscreenComposerOpen] =
    useState(false);

  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useGmailStats(isLoaded && isSignedIn);

  const {
    data: inboxThreadsData,
    isLoading: inboxThreadsLoading,
    refetch: refetchInboxThreads,
  } = useEmailThreads(submittedSearch, isLoaded && isSignedIn);

  const {
    data: sentThreadsData,
    isLoading: sentThreadsLoading,
    refetch: refetchSentThreads,
  } = useSentThreads(isLoaded && isSignedIn && activeTab === "sent");

  const {
    data: trashThreadsData,
    isLoading: trashThreadsLoading,
    refetch: refetchTrashThreads,
  } = useTrashThreads(isLoaded && isSignedIn && activeTab === "trash");

  const {
    data: spamThreadsData,
    isLoading: spamThreadsLoading,
    refetch: refetchSpamThreads,
  } = useSpamThreads(isLoaded && isSignedIn && activeTab === "spam");

  // Get current data based on active tab
  const getCurrentThreadsData = () => {
    switch (activeTab) {
      case "sent":
        return sentThreadsData;
      case "trash":
        return trashThreadsData;
      case "spam":
        return spamThreadsData;
      case "ai":
        // For AI dashboard, show empty data or handle separately
        return {
          success: true,
          data: {
            threads: [],
            totalThreads: 0,
            threadsWithMultipleMessages: 0,
            unreadThreads: 0,
          },
        };
      default:
        return inboxThreadsData;
    }
  };

  const getCurrentThreadsLoading = () => {
    switch (activeTab) {
      case "sent":
        return sentThreadsLoading;
      case "trash":
        return trashThreadsLoading;
      case "spam":
        return spamThreadsLoading;
      case "ai":
        return false; // AI dashboard doesn't load threads
      default:
        return inboxThreadsLoading;
    }
  };

  const threadsData = getCurrentThreadsData();
  const threadsLoading = getCurrentThreadsLoading();

  const refetchCurrentThreads = useCallback(() => {
    switch (activeTab) {
      case "sent":
        refetchSentThreads();
        break;
      case "trash":
        refetchTrashThreads();
        break;
      case "spam":
        refetchSpamThreads();
        break;
      case "ai":
        // AI dashboard doesn't need to refetch threads
        break;
      default:
        refetchInboxThreads();
        break;
    }
  }, [
    activeTab,
    refetchInboxThreads,
    refetchSentThreads,
    refetchSpamThreads,
    refetchTrashThreads,
  ]);

  const handleGetEmails = () => {
    refetchCurrentThreads();
  };
  const [activeMode, setActiveMode] = useState("normal");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background">
      {/* Page Header */}
      <DashboardNavbar
        totalMails={stats?.inbox.totalMessages || 0}
        mail={user?.primaryEmailAddress?.emailAddress || "Loading..."}
        onComposeClick={() => setIsFullscreenComposerOpen(true)}
      />
      <main className="h-[calc(100vh-4rem)] flex flex-col">
        <div className="flex-1 flex flex-col px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex justify-center mb-8">
            <Tabs
              value={activeMode}
              onValueChange={setActiveMode}
              className="flex-1 flex flex-col max-w-6xl"
            >
              <TabsList className="grid grid-cols-2 mx-auto glass rounded-2xl p-2 border-0 shadow-lg hover-lift w-fit h-fit">
                <TabsTrigger
                  value="normal"
                  className="group px-6 sm:px-8 py-3 sm:py-4 text-sm sm:text-base font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:scale-105 hover:bg-muted/50 flex items-center gap-2"
                >
                  <Mail className="w-4 h-4 transition-transform duration-300 group-data-[state=active]:scale-110" />
                  <span className="hidden sm:inline">Normal</span>
                </TabsTrigger>
                <TabsTrigger
                  value="ai"
                  className="group px-6 sm:px-8 py-3 sm:py-4 text-sm sm:text-base font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-lg data-[state=active]:scale-105 hover:bg-muted/50 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 transition-transform duration-300 group-data-[state=active]:scale-110 group-data-[state=active]:animate-pulse" />
                  <span className="hidden sm:inline">AI Mode</span>
                </TabsTrigger>
              </TabsList>

              <div className="flex-1 mt-8">
                <TabsContent
                  value="normal"
                  className="flex-1 flex flex-col space-y-0 fade-in-scale"
                >
                  <EmailCategories onCategoryChange={setSelectedCategory} />
                  <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
                    {/* Loading States */}
                    {statsLoading && (
                      <Card className="border border-border shadow-xl">
                        <CardContent className="p-16">
                          <div className="flex flex-col items-center space-y-6">
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            <div className="text-center space-y-2">
                              <p className="font-semibold text-foreground text-xl">
                                Loading Gmail Analytics
                              </p>
                              <p className="text-base text-muted-foreground">
                                Fetching your email insights...
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Error States */}
                    {statsError && (
                      <Card className="border border-destructive/20 bg-destructive/5 shadow-xl">
                        <CardContent className="p-12">
                          <div className="text-center space-y-6">
                            <div className="w-16 h-16 mx-auto rounded-full bg-destructive/10 flex items-center justify-center">
                              <span className="text-destructive text-2xl font-bold">
                                !
                              </span>
                            </div>
                            <div className="space-y-3">
                              <h3 className="font-bold text-destructive text-xl">
                                Unable to Load Statistics
                              </h3>
                              <p className="text-base text-muted-foreground">
                                {statsError.message}
                              </p>
                              <Button
                                variant="outline"
                                size="lg"
                                className="mt-4 bg-transparent shadow-lg hover:shadow-xl transition-all duration-300"
                                onClick={() => window.location.reload()}
                              >
                                Try Again
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Stats Overview */}
                    {stats && (
                      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                        <Card className="border border-border hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-card to-card/80">
                          <CardContent className="p-8">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                  Total Messages
                                </h3>
                                <div className="w-3 h-3 bg-primary rounded-full" />
                              </div>
                              <div className="space-y-2">
                                <div className="text-4xl font-bold text-foreground">
                                  {stats.inbox.totalMessages.toLocaleString()}
                                </div>
                                <p className="text-base text-muted-foreground">
                                  {stats.inbox.readMessages.toLocaleString()}{" "}
                                  read
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="border border-border hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-card to-card/80">
                          <CardContent className="p-8">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                  Unread Messages
                                </h3>
                                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                              </div>
                              <div className="space-y-2">
                                <div className="text-4xl font-bold text-foreground">
                                  {stats.inbox.unreadMessages.toLocaleString()}
                                </div>
                                <p className="text-base text-muted-foreground">
                                  {stats.inbox.unreadPercentage}% of total
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="border border-border hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-card to-card/80">
                          <CardContent className="p-8">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                  Conversations
                                </h3>
                                <div className="w-3 h-3 bg-green-500 rounded-full" />
                              </div>
                              <div className="space-y-2">
                                <div className="text-4xl font-bold text-foreground">
                                  {stats.inbox.totalThreads.toLocaleString()}
                                </div>
                                <p className="text-base text-muted-foreground">
                                  Active threads
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="border border-border hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-card to-card/80">
                          <CardContent className="p-8">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                  Categories
                                </h3>
                                <div className="w-3 h-3 bg-purple-500 rounded-full" />
                              </div>
                              <div className="space-y-2">
                                <div className="text-4xl font-bold text-foreground">
                                  {Object.keys(stats.otherLabels).length}
                                </div>
                                <p className="text-base text-muted-foreground">
                                  Label system
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}

                    {/* Email Dashboard Component */}
                    <EmailDashboard
                      threadsData={threadsData}
                      threadsLoading={threadsLoading}
                      refetchThreads={refetchCurrentThreads}
                      title=""
                      activeTab={activeTab}
                    />
                  </div>
                </TabsContent>

                <TabsContent
                  value="ai"
                  className="flex-1 flex flex-col space-y-0 fade-in-scale"
                >
                  <AIDashboard />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Full-Screen Email Composer */}
      {isFullscreenComposerOpen && (
        <EmailComposer
          isOpen={isFullscreenComposerOpen}
          onClose={() => setIsFullscreenComposerOpen(false)}
          onSent={() => {
            setIsFullscreenComposerOpen(false);
            handleGetEmails(); // Refresh the email list
          }}
        />
      )}
    </div>
  );
}
