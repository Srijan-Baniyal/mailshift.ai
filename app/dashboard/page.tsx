"use client";

import {
  useMessagesWithMetadata,
  useFullMessage,
  useGmailStats,
  useThreadMessages,
  useEmailThreads,
  useSentThreads,
  useTrashThreads,
  useSpamThreads,
  type EmailThread,
  downloadAttachment,
  markAsRead,
  markAsUnread,
  trashOperation,
  spamOperation,
} from "@/lib/queries";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "next-themes";
import sanitizeHtml from "sanitize-html";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  extractEmailBody,
  extractHeaders,
  extractAttachments,
  processEmailHtml,
} from "@/lib/EmailUtils";
import EmailViewer from "@/components/EmailViewer";
import EmailComposer from "@/components/EmailComposer";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster, toast } from "sonner";
import {
  Compass as Compose,
  Mail,
  MailOpen,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Inbox,
  ImageIcon,
  FileText,
  Search,
  Plus,
  RefreshCw,
  Send,
  X,
} from "lucide-react";

export default function Dashboard({
  activeTab = "inbox",
}: {
  activeTab?: string;
}) {
  const { theme } = useTheme();
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null
  );
  const [shouldLoadImages, setShouldLoadImages] = useState(false);
  const [blockedImagesCount, setBlockedImagesCount] = useState(0);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("in:inbox");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isFullscreenComposerOpen, setIsFullscreenComposerOpen] =
    useState(false);
  const autoMarkAsReadTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [autoMarkedAsRead, setAutoMarkedAsRead] = useState<Set<string>>(
    new Set()
  );
  const emailBodyRef = useRef<HTMLDivElement>(null);
  const [isEmailBodyVisible, setIsEmailBodyVisible] = useState(false);
  const [autoMarkTimerActive, setAutoMarkTimerActive] = useState(false);
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useGmailStats();
  const { isLoading: messagesLoading } = useMessagesWithMetadata();
  const { data: selectedMessageData, isLoading: messageLoading } =
    useFullMessage(selectedMessageId || "", !!selectedMessageId);

  // Use threads for different views based on active tab
  const {
    data: inboxThreadsData,
    isLoading: inboxThreadsLoading,
    refetch: refetchInboxThreads,
  } = useEmailThreads(submittedSearch);

  const {
    data: sentThreadsData,
    isLoading: sentThreadsLoading,
    refetch: refetchSentThreads,
  } = useSentThreads(activeTab === "sent");

  const {
    data: trashThreadsData,
    isLoading: trashThreadsLoading,
    refetch: refetchTrashThreads,
  } = useTrashThreads(activeTab === "trash");

  const {
    data: spamThreadsData,
    isLoading: spamThreadsLoading,
    refetch: refetchSpamThreads,
  } = useSpamThreads(activeTab === "spam");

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
    setSelectedMessageId(null);
    refetchCurrentThreads();
  };

  const handleGetFullMessage = (messageId: string) => {
    setSelectedMessageId(messageId);
  };

  const handleMarkAsRead = async (threadId: string) => {
    try {
      await markAsRead({ threadId });
      toast.success("Marked as read");
      // Refresh data to reflect changes
      refetchCurrentThreads();
    } catch (error) {
      console.error("Error marking as read:", error);
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkAsUnread = async (threadId: string) => {
    try {
      await markAsUnread({ threadId });
      toast.success("Marked as unread");
      // Refresh data to reflect changes
      refetchCurrentThreads();
    } catch (error) {
      console.error("Error marking as unread:", error);
      toast.error("Failed to mark as unread");
    }
  };

  const handleTrashOperation = async (
    threadId: string,
    action: "move_to_trash" | "restore_from_trash"
  ) => {
    try {
      await trashOperation({ threadId, action });
      toast.success(
        action === "move_to_trash" ? "Moved to trash" : "Restored from trash"
      );
      // Refresh both current view and related views
      refetchCurrentThreads();
      if (action === "move_to_trash" && activeTab === "inbox") {
        refetchTrashThreads();
      } else if (action === "restore_from_trash" && activeTab === "trash") {
        refetchInboxThreads();
      }
    } catch (error) {
      console.error("Error with trash operation:", error);
      toast.error("Failed to perform trash operation");
    }
  };

  const handleSpamOperation = async (
    threadId: string,
    action: "mark_as_spam" | "unmark_as_spam"
  ) => {
    try {
      await spamOperation({ threadId, action });
      toast.success(
        action === "mark_as_spam" ? "Marked as spam" : "Unmarked as spam"
      );
      // Refresh both current view and related views
      refetchCurrentThreads();
      if (action === "mark_as_spam" && activeTab === "inbox") {
        refetchSpamThreads();
      } else if (action === "unmark_as_spam" && activeTab === "spam") {
        refetchInboxThreads();
      }
    } catch (error) {
      console.error("Error with spam operation:", error);
      toast.error("Failed to perform spam operation");
    }
  };

  // Auto-mark as read functionality
  const startAutoMarkAsReadTimer = useCallback(
    (threadId: string, isUnread: boolean) => {
      // Clear any existing timer
      if (autoMarkAsReadTimerRef.current) {
        clearTimeout(autoMarkAsReadTimerRef.current);
      }

      // Only start timer if the email is unread and hasn't been auto-marked yet
      if (isUnread && !autoMarkedAsRead.has(threadId)) {
        setAutoMarkTimerActive(true);
        autoMarkAsReadTimerRef.current = setTimeout(async () => {
          try {
            await markAsRead({ threadId });
            setAutoMarkedAsRead((prev) => new Set([...prev, threadId]));
            setAutoMarkTimerActive(false);
            toast.success("Automatically marked as read", { duration: 2000 });
            // Refresh data to reflect changes
            refetchCurrentThreads();
          } catch (error) {
            console.error("Error auto-marking as read:", error);
            setAutoMarkTimerActive(false);
          }
        }, 5000); // 5 seconds
      }
    },
    [autoMarkedAsRead, refetchCurrentThreads]
  );

  const clearAutoMarkAsReadTimer = () => {
    if (autoMarkAsReadTimerRef.current) {
      clearTimeout(autoMarkAsReadTimerRef.current);
      autoMarkAsReadTimerRef.current = null;
    }
    setAutoMarkTimerActive(false);
  };

  // Clear timer when component unmounts or selected message changes
  useEffect(() => {
    return () => {
      clearAutoMarkAsReadTimer();
    };
  }, []);

  // Force refetch when tab changes
  useEffect(() => {
    console.log("Active tab changed to:", activeTab);
    console.log("Thread data availability:", {
      inbox: !!inboxThreadsData,
      sent: !!sentThreadsData,
      trash: !!trashThreadsData,
      spam: !!spamThreadsData,
    });

    if (activeTab !== "ai") {
      refetchCurrentThreads();
    }
  }, [
    activeTab,
    inboxThreadsData,
    sentThreadsData,
    trashThreadsData,
    spamThreadsData,
    refetchCurrentThreads,
  ]);

  // Use threads for the main inbox display
  const threadsDataSuccess = threadsData?.success ? threadsData.data : null;
  const filteredThreads = threadsDataSuccess?.threads || [];
  const selectedMessage = selectedMessageData?.success
    ? selectedMessageData.data
    : null;

  // Get thread messages if a message is selected and has a threadId
  const selectedMessageThreadId = selectedMessage?.threadId;
  const { data: threadData, isLoading: threadLoading } = useThreadMessages(
    selectedMessageThreadId || "",
    !!selectedMessageThreadId
  );

  // Extract thread messages if available
  const threadMessages =
    threadData?.success && threadData.data.threads.length > 0
      ? threadData.data.threads[0].messages
      : [];

  // Check if this email is part of a conversation (more than 1 message in thread)
  const hasConversation = threadMessages.length > 1;

  // Intersection Observer for email body visibility
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsEmailBodyVisible(entry.isIntersecting);
      },
      { threshold: 0.5 } // 50% of the email body needs to be visible
    );

    if (emailBodyRef.current) {
      observer.observe(emailBodyRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [selectedMessage?.id]);

  // Start auto-mark timer when a message is selected and viewed
  useEffect(() => {
    if (selectedMessage && selectedMessage.threadId && isEmailBodyVisible) {
      const isUnread = selectedMessage.labelIds?.includes("UNREAD") || false;
      startAutoMarkAsReadTimer(selectedMessage.threadId, isUnread);
    } else {
      // Clear timer if email body is not visible
      clearAutoMarkAsReadTimer();
    }

    return () => {
      clearAutoMarkAsReadTimer();
    };
  }, [selectedMessage, isEmailBodyVisible, startAutoMarkAsReadTimer]);

  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);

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
              <Dialog open={isComposerOpen} onOpenChange={setIsComposerOpen}>
                <DialogTrigger asChild></DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogTitle className="sr-only">Compose Email</DialogTitle>
                  <EmailComposer
                    onClose={() => setIsComposerOpen(false)}
                    onSent={() => {
                      setIsComposerOpen(false);
                      handleGetEmails();
                    }}
                  />
                </DialogContent>
              </Dialog>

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
                disabled={messagesLoading}
                className="font-semibold shadow-lg hover:shadow-xl transition-all duration-300 bg-transparent"
              >
                {messagesLoading ? (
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

        {/* Email Management Section */}
        <Card className="shadow-xl bg-gradient-to-br from-card to-card/80">
          <CardHeader className="pb-4 border-b">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <CardTitle className="text-3xl font-bold">
                {activeTab === "sent"
                  ? "Sent"
                  : activeTab === "trash"
                  ? "Trash"
                  : activeTab === "spam"
                  ? "Spam"
                  : activeTab === "ai"
                  ? "AI Dashboard"
                  : "Inbox"}
                <Badge variant="secondary" className="ml-4 text-base px-4 py-2">
                  {filteredThreads.length} /{" "}
                  {threadsDataSuccess?.totalThreads || 0}
                </Badge>
              </CardTitle>

              <div className="flex items-center gap-4">
                <div className="relative flex-1 sm:w-96">
                  <Input
                    placeholder="Search conversations..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setSubmittedSearch(search);
                      }
                    }}
                    className="pl-12 text-base py-3 shadow-lg"
                  />
                  <Button
                    onClick={() => setSubmittedSearch(search)}
                    disabled={
                      inboxThreadsLoading && submittedSearch !== "in:inbox"
                    }
                    variant="ghost"
                    size="icon"
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-8 w-8"
                  >
                    <Search className="h-5 w-5" />
                  </Button>
                </div>
                <Button
                  onClick={handleGetEmails}
                  disabled={inboxThreadsLoading}
                  variant="outline"
                  size="lg"
                  className="font-semibold shadow-lg hover:shadow-xl transition-all duration-300 bg-transparent"
                >
                  {inboxThreadsLoading ? "Refreshing..." : "Refresh"}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-6">
              {threadsLoading && (
                <div className="space-y-6">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="p-6 rounded-2xl bg-muted animate-pulse shadow-lg"
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="h-5 bg-muted-foreground/20 rounded-full w-40"></div>
                          <div className="h-4 bg-muted-foreground/20 rounded-full w-20"></div>
                        </div>
                        <div className="h-6 bg-muted-foreground/20 rounded-full w-3/4"></div>
                        <div className="h-4 bg-muted-foreground/20 rounded-full w-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-4">
                {filteredThreads.map((thread: EmailThread) => {
                  const isActive =
                    selectedMessage &&
                    thread.messages.some((m) => m.id === selectedMessageId);
                  const senderName = thread.latestFrom.includes("<")
                    ? thread.latestFrom.split("<")[0].trim().replace(/"/g, "")
                    : thread.latestFrom;

                  return (
                    <div
                      key={thread.threadId}
                      className={`group relative p-6 rounded-2xl border transition-all duration-300 hover:shadow-xl cursor-pointer bg-gradient-to-r from-card to-card/80 ${
                        isActive
                          ? "bg-accent border-primary/30 shadow-xl scale-[1.02]"
                          : "border-border hover:bg-accent/30 hover:scale-[1.01]"
                      }`}
                      onClick={() => {
                        const latestMessage = thread.messages[0];
                        handleGetFullMessage(latestMessage.id);
                        setIsEmailDialogOpen(true);
                      }}
                    >
                      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-2 bg-background/90 backdrop-blur-sm p-2 rounded-xl border shadow-lg">
                        {/* Read/Unread actions for inbox and spam */}
                        {(activeTab === "inbox" || activeTab === "spam") &&
                          (thread.hasUnread ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(thread.threadId);
                              }}
                              className="h-7 w-7"
                              title="Mark as read"
                            >
                              <MailOpen className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsUnread(thread.threadId);
                              }}
                              className="h-7 w-7"
                              title="Mark as unread"
                            >
                              <Mail className="h-4 w-4" />
                            </Button>
                          ))}

                        {/* Trash actions */}
                        {activeTab === "inbox" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTrashOperation(
                                thread.threadId,
                                "move_to_trash"
                              );
                            }}
                            className="h-7 w-7"
                            title="Move to trash"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}

                        {activeTab === "trash" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTrashOperation(
                                thread.threadId,
                                "restore_from_trash"
                              );
                            }}
                            className="h-7 w-7"
                            title="Restore from trash"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        )}

                        {/* Spam actions */}
                        {activeTab === "inbox" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSpamOperation(
                                thread.threadId,
                                "mark_as_spam"
                              );
                            }}
                            className="h-7 w-7"
                            title="Mark as spam"
                          >
                            <AlertTriangle className="h-4 w-4" />
                          </Button>
                        )}

                        {activeTab === "spam" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSpamOperation(
                                thread.threadId,
                                "unmark_as_spam"
                              );
                            }}
                            className="h-7 w-7"
                            title="Not spam"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      <div className="space-y-4 pr-12">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="flex items-center gap-3">
                              <p className="text-lg font-bold truncate text-foreground">
                                {senderName}
                              </p>
                              {thread.hasUnread && (
                                <div className="w-3 h-3 bg-primary rounded-full flex-shrink-0 animate-pulse" />
                              )}
                              {thread.messageCount > 1 && (
                                <Badge
                                  variant="secondary"
                                  className="text-sm px-3 py-1 h-6 font-semibold"
                                >
                                  {thread.messageCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground flex-shrink-0 font-semibold">
                            {thread.latestDate
                              ? new Date(thread.latestDate).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                  }
                                )
                              : ""}
                          </p>
                        </div>

                        <div className="space-y-3">
                          <p className="text-lg font-semibold text-foreground truncate leading-tight">
                            {thread.subject || "(No Subject)"}
                          </p>
                          <p className="text-base text-muted-foreground truncate leading-relaxed">
                            {sanitizeHtml(thread.snippet)}
                          </p>
                          {thread.messageCount > 1 && (
                            <div className="flex items-center gap-3 pt-2">
                              <div className="text-sm text-primary font-semibold">
                                {thread.messageCount} messages
                              </div>
                              {thread.summary.unreadCount > 0 && (
                                <>
                                  <span className="text-sm text-muted-foreground">
                                    •
                                  </span>
                                  <div className="text-sm text-orange-500 font-semibold">
                                    {thread.summary.unreadCount} unread
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredThreads.length === 0 && !threadsLoading && (
                <div className="text-center py-24 space-y-6">
                  <div className="w-32 h-32 mx-auto bg-accent rounded-full flex items-center justify-center">
                    <Inbox className="w-16 h-16 text-muted-foreground" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold text-foreground">
                      No conversations found
                    </h3>
                    <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed">
                      {search
                        ? "Try a different search term"
                        : "Your inbox appears to be empty or try refreshing"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {isEmailDialogOpen && (
        <div
          className="fixed top-0 left-0 right-0 bottom-0 w-screen h-screen min-h-screen bg-black/50 backdrop-blur-md z-50 animate-in fade-in-0 duration-300"
          style={{ minHeight: "100vh", minWidth: "100vw" }}
        >
          <div className="h-full w-full flex items-center justify-center p-4">
            <div className="w-full h-full max-w-7xl bg-background rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 duration-500 flex flex-col overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b bg-card">
                <div className="flex items-center gap-4">
                  <h1 className="text-2xl font-bold text-foreground">
                    {selectedMessage
                      ? (extractHeaders(selectedMessage).subject || "No Subject")
                      : "Loading Subject ... "}
                  </h1>
                  {selectedMessage?.labelIds?.includes("UNREAD") && (
                    <div className="flex items-center gap-2 text-orange-600 animate-in slide-in-from-left-2 duration-300">
                      <Mail className="w-4 h-4" />
                      <span className="text-sm font-medium">Unread</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {selectedMessage && (
                    <>
                      {selectedMessage.labelIds?.includes("UNREAD") ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            selectedMessage.threadId &&
                            handleMarkAsRead(selectedMessage.threadId)
                          }
                          className="bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-800/30 border-green-200 dark:border-green-800 transition-all duration-200"
                        >
                          <MailOpen className="h-4 w-4 mr-2 text-green-600" />
                          Mark as Read
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            selectedMessage.threadId &&
                            handleMarkAsUnread(selectedMessage.threadId)
                          }
                          className="bg-orange-50 hover:bg-orange-100 dark:bg-orange-900/20 dark:hover:bg-orange-800/30 border-orange-200 dark:border-orange-800 transition-all duration-200"
                        >
                          <Mail className="h-4 w-4 mr-2 text-orange-600" />
                          Mark as Unread
                        </Button>
                      )}
                    </>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEmailDialogOpen(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {messageLoading && (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center space-y-6">
                    <div className="w-16 h-16 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <div className="space-y-2">
                      <p className="text-lg font-semibold text-foreground">
                        Loading conversation
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Fetching your message content...
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {selectedMessage && (
                <div className="flex-1 overflow-y-auto p-6">
                  {(() => {
                    const headers = extractHeaders(selectedMessage);
                    const { text, html } = extractEmailBody(selectedMessage);
                    const attachments = extractAttachments(selectedMessage);

                    let processedHtml = "";
                    let hasBlockedImages = false;

                    if (html) {
                      const result = processEmailHtml({
                        html,
                        shouldLoadImages,
                        theme: (theme === "dark" ? "dark" : "light") as
                          | "light"
                          | "dark",
                      });
                      processedHtml = result.processedHtml;
                      hasBlockedImages = result.hasBlockedImages;

                      if (hasBlockedImages && blockedImagesCount === 0) {
                        setBlockedImagesCount(1);
                      } else if (!hasBlockedImages && blockedImagesCount > 0) {
                        setBlockedImagesCount(0);
                      }
                    }

                    return (
                      <div className="space-y-6">
                        {/* Auto Mark Timer */}
                        {autoMarkTimerActive &&
                          selectedMessage.labelIds?.includes("UNREAD") && (
                            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
                              <div className="flex items-center gap-3">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                                <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
                                  Will automatically mark as read in 5
                                  seconds...
                                </p>
                              </div>
                            </div>
                          )}

                        {/* Email Header Card */}
                        <div className="border rounded-xl p-6 space-y-4 border-border bg-card/50">
                          <div className="space-y-2">
                            <p className="font-medium text-foreground text-base">
                              <span className="text-muted-foreground">
                                From:
                              </span>{" "}
                              {headers.from}
                            </p>
                          </div>

                          {headers.to && (
                            <div className="space-y-2">
                              <p className="text-foreground text-base">
                                <span className="text-muted-foreground">
                                  To:
                                </span>{" "}
                                {headers.to}
                              </p>
                            </div>
                          )}

                          <div className="space-y-2">
                            <p className="text-foreground text-base">
                              <span className="text-muted-foreground">
                                Received on:
                              </span>{" "}
                              {headers.date
                                ? new Date(headers.date).toLocaleDateString(
                                    "en-US",
                                    {
                                      day: "numeric",
                                      month: "long",
                                      year: "numeric",
                                    }
                                  ) +
                                  " at " +
                                  new Date(headers.date).toLocaleTimeString(
                                    "en-US",
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                      hour12: true,
                                    }
                                  )
                                : "Unknown"}
                            </p>
                          </div>

                          {hasConversation && (
                            <div className="pt-4 border-t border-border">
                              <div className="space-y-3">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                  Thread
                                </div>
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary">
                                  <span className="text-sm font-medium text-foreground">
                                    {threadMessages.length} messages in
                                    conversation
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Image Loading Controls */}
                        {hasBlockedImages && (
                          <div className="bg-amber-50 dark:bg-amber-950/20 rounded-xl p-6 border border-amber-200 dark:border-amber-800">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <ImageIcon className="w-6 h-6 text-muted-foreground" />
                                <div className="space-y-1">
                                  <span className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                                    Privacy Shield Active
                                  </span>
                                  <p className="text-xs text-amber-600 dark:text-amber-400">
                                    External images are blocked to protect your
                                    privacy
                                  </p>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setShouldLoadImages(!shouldLoadImages)
                                }
                                className="border-0 text-amber-700 dark:text-amber-300 hover:shadow-md transition-all"
                              >
                                {shouldLoadImages
                                  ? "Block Images"
                                  : "Load Images"}
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Email Body */}
                        <div className="space-y-6">
                          <div className="border rounded-xl overflow-hidden border-border bg-card/30">
                            <div className="p-8">
                              <div
                                ref={emailBodyRef}
                                className="prose dark:prose-invert max-w-none prose-lg"
                              >
                                {processedHtml ? (
                                  <EmailViewer
                                    html={processedHtml}
                                    text={text}
                                    height={600}
                                  />
                                ) : (
                                  <pre className="whitespace-pre-wrap font-sans text-base leading-relaxed text-foreground">
                                    {text}
                                  </pre>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Attachments Section */}
                        {(() => {
                          if (attachments.length === 0) {
                            return (
                              <div className="space-y-6">
                                <div className="border rounded-xl p-8 text-center border-border bg-card/30">
                                  <div className="space-y-4">
                                    <FileText className="w-16 h-16 text-muted-foreground mx-auto" />
                                    <p className="text-base text-muted-foreground">
                                      No attachments found
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-6">
                              <div className="border rounded-xl p-8 border-border bg-card/30">
                                <div className="grid gap-6">
                                  {attachments.map((attachment, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center justify-between p-6 rounded-xl border border-border hover:shadow-sm transition-shadow bg-background/50"
                                    >
                                      <div className="flex items-center gap-6">
                                        <div className="w-16 h-16 bg-secondary rounded-xl flex items-center justify-center">
                                          <FileText className="w-8 h-8" />
                                        </div>
                                        <div className="space-y-1">
                                          <p className="text-base font-semibold text-foreground">
                                            {attachment.filename}
                                          </p>
                                          <p className="text-sm text-muted-foreground">
                                            {attachment.mimeType} •{" "}
                                            {Math.round(attachment.size / 1024)}{" "}
                                            KB
                                          </p>
                                        </div>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={async () => {
                                          try {
                                            const response =
                                              await downloadAttachment(
                                                selectedMessage.id,
                                                attachment.attachmentId
                                              );
                                            if (
                                              response.success &&
                                              response.data?.data
                                            ) {
                                              // Convert base64 to blob and download
                                              const binaryString = atob(
                                                response.data.data
                                                  .replace(/-/g, "+")
                                                  .replace(/_/g, "/")
                                              );
                                              const bytes = new Uint8Array(
                                                binaryString.length
                                              );
                                              for (
                                                let i = 0;
                                                i < binaryString.length;
                                                i++
                                              ) {
                                                bytes[i] =
                                                  binaryString.charCodeAt(i);
                                              }
                                              const blob = new Blob([bytes], {
                                                type: attachment.mimeType,
                                              });
                                              const url =
                                                window.URL.createObjectURL(
                                                  blob
                                                );
                                              const link =
                                                document.createElement("a");
                                              link.href = url;
                                              link.download =
                                                attachment.filename;
                                              document.body.appendChild(link);
                                              link.click();
                                              document.body.removeChild(link);
                                              window.URL.revokeObjectURL(url);
                                            }
                                          } catch (error) {
                                            console.error(
                                              "Error downloading attachment:",
                                              error
                                            );
                                          }
                                        }}
                                        className="text-primary hover:shadow-md transition-shadow"
                                      >
                                        ⬇️ Download
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Thread Conversation Section */}
                        {hasConversation && (
                          <div className="space-y-6 mt-12 pt-8 border-t border-border">
                            <div className="text-center">
                              <h3 className="text-2xl font-bold text-foreground">
                                Conversation Thread
                              </h3>
                              <p className="text-sm text-muted-foreground mt-1">
                                {threadMessages.length} messages in this
                                conversation
                              </p>
                            </div>

                            <div className="space-y-6 max-h-[40vh] overflow-y-auto">
                              {/* Sort thread messages chronologically (oldest first) for conversation flow */}
                              {threadMessages
                                .sort((a, b) => {
                                  const dateA = new Date(
                                    a.date || a.internalDate || 0
                                  ).getTime();
                                  const dateB = new Date(
                                    b.date || b.internalDate || 0
                                  ).getTime();
                                  return dateA - dateB; // Oldest first for conversation flow
                                })
                                .map((message) => {
                                  const isCurrentMessage =
                                    message.id === selectedMessageId;
                                  const senderName = message.from.includes("<")
                                    ? message.from
                                        .split("<")[0]
                                        .trim()
                                        .replace(/"/g, "")
                                    : message.from;

                                  const isUnread =
                                    message.labelIds &&
                                    message.labelIds.includes("UNREAD");

                                  return (
                                    <div
                                      key={message.id}
                                      className={`rounded-xl p-6 transition-all duration-300 shadow-sm hover:shadow-md ${
                                        isCurrentMessage
                                          ? "bg-accent border-primary/20 border"
                                          : isUnread
                                          ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800"
                                          : "border border-border bg-card/30"
                                      }`}
                                    >
                                      <div className="flex items-start justify-between mb-4">
                                        <div className="space-y-1">
                                          <p className="text-base font-bold text-foreground">
                                            {senderName}
                                          </p>
                                          <p className="text-sm text-muted-foreground font-medium">
                                            {message.date
                                              ? new Date(
                                                  message.date
                                                ).toLocaleDateString("en-US", {
                                                  month: "short",
                                                  day: "numeric",
                                                  hour: "2-digit",
                                                  minute: "2-digit",
                                                })
                                              : "Unknown"}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {isCurrentMessage && (
                                            <Badge className="text-xs bg-primary text-primary-foreground border-0">
                                              Current
                                            </Badge>
                                          )}
                                          {isUnread && (
                                            <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></div>
                                          )}
                                        </div>
                                      </div>

                                      {message.subject &&
                                        message.subject !== headers.subject && (
                                          <p className="text-sm font-semibold mb-3 text-foreground">
                                            {message.subject}
                                          </p>
                                        )}

                                      <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                                        {sanitizeHtml(message.snippet)}
                                      </p>

                                      {!isCurrentMessage && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            handleGetFullMessage(message.id)
                                          }
                                          className="text-xs h-8 hover:shadow-md transition-shadow"
                                        >
                                          View Message
                                        </Button>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
