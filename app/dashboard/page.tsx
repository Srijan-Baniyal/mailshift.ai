"use client";

import {
  useGmailStats,
  useEmailThreads,
  useSentThreads,
  useTrashThreads,
  useSpamThreads,
} from "@/lib/queries";
import { useAuth } from "@clerk/nextjs";
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent} from "@/components/ui/card";
import { Compass as Compose } from "lucide-react";
import EmailComposer from "@/components/DashboardComponents/EmailComposer";
import EmailDashboard from "@/components/DashboardComponents/EmailDashboard";

export default function Dashboard({
  activeTab = "inbox",
}: {
  activeTab?: string;
}) {
  const { isSignedIn, isLoaded } = useAuth();
  const [submittedSearch, setSubmittedSearch] = useState("in:inbox");
  const [isFullscreenComposerOpen, setIsFullscreenComposerOpen] =
    useState(false);

  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useGmailStats(isLoaded && isSignedIn);

  // Use threads for different views based on active tab
  const {
    data: inboxThreadsData,
    isLoading: inboxThreadsLoading,
    refetch: refetchInboxThreads,
  } = useEmailThreads(submittedSearch, isLoaded && isSignedIn);

  const {
    data: sentThreadsData,
    isLoading: sentThreadsLoading,
    refetch: refetchSentThreads,
  } = useSentThreads((isLoaded && isSignedIn) && activeTab === "sent");

  const {
    data: trashThreadsData,
    isLoading: trashThreadsLoading,
    refetch: refetchTrashThreads,
  } = useTrashThreads((isLoaded && isSignedIn) && activeTab === "trash");

  const {
    data: spamThreadsData,
    isLoading: spamThreadsLoading,
    refetch: refetchSpamThreads,
  } = useSpamThreads((isLoaded && isSignedIn) && activeTab === "spam");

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

  const getTitle = () => {
    switch (activeTab) {
      case "sent":
        return "Sent";
      case "trash":
        return "Trash";
      case "spam":
        return "Spam";
      case "ai":
        return "AI Dashboard";
      default:
        return "Inbox";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Page Header */}
      <div className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold text-foreground">
                Email Dashboard
              </h1>
              <p className="text-muted-foreground text-lg">
                Manage and analyze your Gmail inbox
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Button
                onClick={() => setIsFullscreenComposerOpen(true)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-3 text-base shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Compose className="w-5 h-5 mr-3" />
                Compose
              </Button>

              <Button
                variant="outline"
                size="lg"
                onClick={handleGetEmails}
                disabled={threadsLoading}
                className="font-semibold shadow-lg hover:shadow-xl transition-all duration-300 bg-transparent"
              >
                {threadsLoading ? (
                  <>
                    <div className="w-5 h-5 mr-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Refreshing
                  </>
                ) : (
                  "Refresh"
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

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
                  <span className="text-destructive text-2xl font-bold">!</span>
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
                      {stats.inbox.readMessages.toLocaleString()} read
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
          title={getTitle()}
          activeTab={activeTab}
        />
      </div>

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
