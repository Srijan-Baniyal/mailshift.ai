"use client";

import {
  useGmailStats,
  useEmailThreads,
  useSentThreads,
  useTrashThreads,
  useSpamThreads,
  useUnreadThreads,
  useDraftThreads,
} from "@/lib/EmailUtilities/queries";
import { useAuth, useUser } from "@clerk/nextjs";
import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import EmailComposer from "@/components/DashboardComponents/EmailComposer";
import EmailDashboard from "@/components/DashboardComponents/EmailDashboard";
import DashboardNavbar from "@/components/DashboardComponents/DashboardNavbar";
import AIDashboard from "@/components/AiComponents/aiDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Sparkles, Menu } from "lucide-react";
import EmailCategories from "@/components/DashboardComponents/EmailCategories";
import { useSearchParams, useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import DashboardHero from "@/components/DashboardComponents/DashboardHero";
import ExtractionProgress from "@/components/ExtractionProgress";
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

export default function Dashboard() {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState("inbox");
  const [submittedSearch] = useState("in:inbox");
  const [isFullscreenComposerOpen, setIsFullscreenComposerOpen] =
    useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedCategory = searchParams.get("category") || null;
  const isMobile = useIsMobile();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Auto-trigger entity extraction on dashboard load
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      // Trigger auto-extraction after a short delay
      const timer = setTimeout(() => {
        fetch('/api/knowledge-graph/auto-extract', {
          method: 'POST',
        })
          .then(res => res.json())
          .then(data => {
            if (data.success && data.queued > 0) {
              console.log(`✅ Queued ${data.queued} emails for entity extraction`);
            }
          })
          .catch(err => console.error('Failed to trigger auto-extraction:', err));
      }, 2000); // Wait 2 seconds after dashboard loads

      return () => clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn]);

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
  } = useSentThreads(
    isLoaded &&
      isSignedIn &&
      (activeTab === "sent" || selectedCategory === "sent")
  );

  const {
    data: trashThreadsData,
    isLoading: trashThreadsLoading,
    refetch: refetchTrashThreads,
  } = useTrashThreads(
    isLoaded &&
      isSignedIn &&
      (activeTab === "trash" || selectedCategory === "trash")
  );

  const {
    data: spamThreadsData,
    isLoading: spamThreadsLoading,
    refetch: refetchSpamThreads,
  } = useSpamThreads(
    isLoaded &&
      isSignedIn &&
      (activeTab === "spam" || selectedCategory === "spam")
  );

  const {
    data: unreadThreadsData,
    isLoading: unreadThreadsLoading,
    refetch: refetchUnreadThreads,
  } = useUnreadThreads(isLoaded && isSignedIn && selectedCategory === "unread");

  const {
    data: draftThreadsData,
    isLoading: draftThreadsLoading,
    refetch: refetchDraftThreads,
  } = useDraftThreads(isLoaded && isSignedIn && selectedCategory === "drafts");

  // Get current data based on selected category or active tab
  const getCurrentThreadsData = () => {
    if (selectedCategory) {
      switch (selectedCategory) {
        case "unread":
          return unreadThreadsData;
        case "sent":
          return sentThreadsData;
        case "drafts":
          return draftThreadsData;
        case "spam":
          return spamThreadsData;
        case "trash":
          return trashThreadsData;
        case "inbox":
        default:
          return inboxThreadsData;
      }
    }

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
    if (selectedCategory) {
      switch (selectedCategory) {
        case "unread":
          return unreadThreadsLoading;
        case "sent":
          return sentThreadsLoading;
        case "drafts":
          return draftThreadsLoading;
        case "spam":
          return spamThreadsLoading;
        case "trash":
          return trashThreadsLoading;
        case "inbox":
        default:
          return inboxThreadsLoading;
      }
    }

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
    if (selectedCategory) {
      switch (selectedCategory) {
        case "unread":
          refetchUnreadThreads();
          break;
        case "sent":
          refetchSentThreads();
          break;
        case "drafts":
          refetchDraftThreads();
          break;
        case "spam":
          refetchSpamThreads();
          break;
        case "trash":
          refetchTrashThreads();
          break;
        case "inbox":
        default:
          refetchInboxThreads();
          break;
      }
      return;
    }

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
    selectedCategory,
    refetchInboxThreads,
    refetchSentThreads,
    refetchSpamThreads,
    refetchTrashThreads,
    refetchUnreadThreads,
    refetchDraftThreads,
  ]);

  const handleGetEmails = () => {
    refetchCurrentThreads();
  };
  const [activeMode, setActiveMode] = useState("normal");

  const handleViewInbox = () => {
    router.push("/dashboard?category=inbox");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Extraction Progress Notification */}
      <ExtractionProgress />
      
      {/* Page Header */}
      <DashboardNavbar
        totalMails={stats?.inbox.totalMessages || 0}
        mail={user?.primaryEmailAddress?.emailAddress || "Loading..."}
        onComposeClick={() => setIsFullscreenComposerOpen(true)}
      />
      <main className="h-[calc(100vh-4rem)] flex flex-col">
        <div className="flex-1 flex flex-col px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="mb-8">
            <Tabs
              value={activeMode}
              onValueChange={setActiveMode}
              className="flex-1 w-full flex flex-col"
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
                  {selectedCategory ? (
                    <div className="max-w-7xl px-6 py-8 space-y-8">
                      {/* Loading States */}
                      {statsLoading && (
                        <Card className="border border-border shadow-xl">
                          <CardContent className="p-8">
                            <div className="w-full flex flex-col items-center space-y-6">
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
                          <CardContent className="p-8">
                            <div className="w-full text-center space-y-6">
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
                      {/* Email Dashboard Component */}
                      <EmailDashboard
                        threadsData={threadsData}
                        threadsLoading={threadsLoading}
                        refetchThreads={refetchCurrentThreads}
                        title={
                          selectedCategory.charAt(0).toUpperCase() +
                          selectedCategory.slice(1)
                        }
                        activeTab={selectedCategory}
                      />
                    </div>
                  ) : (
                    <div className="flex-1">
                      <DashboardHero
                        stats={stats}
                        onCompose={() => setIsFullscreenComposerOpen(true)}
                        onViewInbox={handleViewInbox}
                      />
                    </div>
                  )}
                  {selectedCategory && (
                    <div className="max-w-7xl px-6 py-8 space-y-8">
                      {isMobile ? (
                        <Drawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
                          <DrawerTrigger asChild>
                            <Button variant="outline" className="mb-4">
                              <Menu className="h-4 w-4 mr-2" />
                              Categories
                            </Button>
                          </DrawerTrigger>
                          <DrawerContent>
                            <DrawerHeader>
                              <DrawerTitle>Email Categories</DrawerTitle>
                            </DrawerHeader>
                            <EmailCategories
                              onCategoryChange={() => {}}
                              stats={{
                                inbox: {
                                  totalMessages: stats?.inbox?.totalMessages || 0,
                                  unreadMessages: stats?.inbox?.unreadMessages || 0,
                                },
                                sent: {
                                  totalMessages:
                                    stats?.otherLabels?.SENT?.messagesTotal || 0,
                                },
                                drafts: {
                                  totalMessages:
                                    stats?.otherLabels?.DRAFT?.messagesTotal || 0,
                                },
                                spam: {
                                  totalMessages:
                                    stats?.otherLabels?.SPAM?.messagesTotal || 0,
                                },
                                trash: {
                                  totalMessages:
                                    stats?.otherLabels?.TRASH?.messagesTotal || 0,
                                },
                              }}
                            />
                          </DrawerContent>
                        </Drawer>
                      ) : (
                        <EmailCategories
                          onCategoryChange={() => {}}
                          stats={{
                            inbox: {
                              totalMessages: stats?.inbox?.totalMessages || 0,
                              unreadMessages: stats?.inbox?.unreadMessages || 0,
                            },
                            sent: {
                              totalMessages:
                                stats?.otherLabels?.SENT?.messagesTotal || 0,
                            },
                            drafts: {
                              totalMessages:
                                stats?.otherLabels?.DRAFT?.messagesTotal || 0,
                            },
                            spam: {
                              totalMessages:
                                stats?.otherLabels?.SPAM?.messagesTotal || 0,
                            },
                            trash: {
                              totalMessages:
                                stats?.otherLabels?.TRASH?.messagesTotal || 0,
                            },
                          }}
                        />
                      )}
                    </div>
                  )}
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
