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
  EmailThread,
  downloadAttachment,
  markAsRead,
  markAsUnread,
  trashOperation,
  spamOperation,
} from "@/lib/queries";
import { useMemo, useState, useEffect, useRef } from "react";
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
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { Toaster, toast } from "sonner";
import { PenTool as Compose, Mail, MailOpen, Trash2, AlertTriangle, RotateCcw } from "lucide-react";

interface DashboardProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export default function Dashboard({ activeTab = "inbox", onTabChange }: DashboardProps = {}) {
  const { theme } = useTheme();
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null
  );
  const [shouldLoadImages, setShouldLoadImages] = useState(false);
  const [blockedImagesCount, setBlockedImagesCount] = useState(0);
  const [search, setSearch] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const autoMarkAsReadTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [autoMarkedAsRead, setAutoMarkedAsRead] = useState<Set<string>>(new Set());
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
  } = useEmailThreads();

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
        return { success: true, data: { threads: [], totalThreads: 0, threadsWithMultipleMessages: 0, unreadThreads: 0 } };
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

  const refetchCurrentThreads = () => {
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
  };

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

  const handleTrashOperation = async (threadId: string, action: 'move_to_trash' | 'restore_from_trash') => {
    try {
      await trashOperation({ threadId, action });
      toast.success(action === 'move_to_trash' ? "Moved to trash" : "Restored from trash");
      // Refresh both current view and related views
      refetchCurrentThreads();
      if (action === 'move_to_trash' && activeTab === 'inbox') {
        refetchTrashThreads();
      } else if (action === 'restore_from_trash' && activeTab === 'trash') {
        refetchInboxThreads();
      }
    } catch (error) {
      console.error("Error with trash operation:", error);
      toast.error("Failed to perform trash operation");
    }
  };

  const handleSpamOperation = async (threadId: string, action: 'mark_as_spam' | 'unmark_as_spam') => {
    try {
      await spamOperation({ threadId, action });
      toast.success(action === 'mark_as_spam' ? "Marked as spam" : "Unmarked as spam");
      // Refresh both current view and related views
      refetchCurrentThreads();
      if (action === 'mark_as_spam' && activeTab === 'inbox') {
        refetchSpamThreads();
      } else if (action === 'unmark_as_spam' && activeTab === 'spam') {
        refetchInboxThreads();
      }
    } catch (error) {
      console.error("Error with spam operation:", error);
      toast.error("Failed to perform spam operation");
    }
  };

  // Auto-mark as read functionality
  const startAutoMarkAsReadTimer = (threadId: string, isUnread: boolean) => {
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
          setAutoMarkedAsRead(prev => new Set([...prev, threadId]));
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
  };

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
    console.log('Active tab changed to:', activeTab);
    console.log('Thread data availability:', {
      inbox: !!inboxThreadsData,
      sent: !!sentThreadsData,
      trash: !!trashThreadsData,
      spam: !!spamThreadsData
    });
    
    if (activeTab !== "ai") {
      refetchCurrentThreads();
    }
  }, [activeTab, inboxThreadsData, sentThreadsData, trashThreadsData, spamThreadsData]);


  // Use threads for the main inbox display
  const threadsDataSuccess = threadsData?.success ? threadsData.data : null;
  const filteredThreads = useMemo(() => {
    if (!threadsDataSuccess?.threads) return [] as EmailThread[];
    const q = search.trim().toLowerCase();
    if (!q) return threadsDataSuccess.threads;
    return threadsDataSuccess.threads.filter((thread: EmailThread) => {
      const hay = `${thread.subject} ${thread.latestFrom} ${
        thread.snippet
      } ${thread.participants.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [threadsDataSuccess, search]);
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
      const isUnread = selectedMessage.labelIds?.includes('UNREAD') || false;
      startAutoMarkAsReadTimer(selectedMessage.threadId, isUnread);
    } else {
      // Clear timer if email body is not visible
      clearAutoMarkAsReadTimer();
    }

    return () => {
      clearAutoMarkAsReadTimer();
    };
  }, [selectedMessage?.id, selectedMessage?.threadId, isEmailBodyVisible]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Email Dashboard</h1>
          <p className="text-muted-foreground">
            Manage and analyze your Gmail inbox
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Dialog open={isComposerOpen} onOpenChange={setIsComposerOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                <Compose className="w-4 h-4 mr-2" />
                Compose Email
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogTitle className="sr-only">Compose Email</DialogTitle>
              <EmailComposer 
                onClose={() => setIsComposerOpen(false)}
                onSent={() => {
                  setIsComposerOpen(false);
                  handleGetEmails(); // Refresh the email list
                }}
              />
            </DialogContent>
          </Dialog>
          
          <Button
            variant="outline"
            size="sm"
            className="relative overflow-hidden"
            onClick={handleGetEmails}
          >
            <div
              className={`absolute inset-0 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 ${
                messagesLoading ? "animate-pulse" : ""
              }`}
            ></div>
            <span className="relative z-10">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Loading States */}
      {statsLoading && (
        <Card className="border-0 shadow-none bg-gradient-to-br from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900">
          <CardContent className="p-8">
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <div className="relative w-12 h-12">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 animate-pulse"></div>
                  <div className="absolute inset-1 rounded-full bg-background"></div>
                  <div className="absolute inset-2 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 animate-ping"></div>
                </div>
              </div>
              <div className="text-center">
                <p className="text-lg font-medium bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Loading Gmail Analytics
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Fetching your email insights...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error States */}
      {statsError && (
        <Card className="border-0 bg-gradient-to-r from-red-50 via-orange-50 to-yellow-50 dark:from-red-950/20 dark:via-orange-950/20 dark:to-yellow-950/20">
          <CardContent className="p-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-red-400 to-orange-500 text-white text-2xl font-bold">
                !
              </div>
              <div>
                <h3 className="text-lg font-semibold text-red-700 dark:text-red-400">
                  Unable to Load Statistics
                </h3>
                <p className="text-sm text-red-600 dark:text-red-500 mt-1">
                  {statsError.message}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/20"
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
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950/20 dark:to-indigo-950/20 hover:shadow-md transition-all duration-300">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                    Total Messages
                  </h3>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    {stats.inbox.totalMessages.toLocaleString()}
                  </div>
                  <p className="text-sm text-blue-600/80 dark:text-blue-400/80">
                    {stats.inbox.readMessages.toLocaleString()} read
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-orange-50 to-red-100 dark:from-orange-950/20 dark:to-red-950/20 hover:shadow-md transition-all duration-300">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-orange-700 dark:text-orange-300 uppercase tracking-wide">
                    Unread Messages
                  </h3>
                  <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                    {stats.inbox.unreadMessages.toLocaleString()}
                  </div>
                  <p className="text-sm text-orange-600/80 dark:text-orange-400/80">
                    {stats.inbox.unreadPercentage}% of total
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/20 dark:to-emerald-950/20 hover:shadow-md transition-all duration-300">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-green-700 dark:text-green-300 uppercase tracking-wide">
                    Conversations
                  </h3>
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-ping"></div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                    {stats.inbox.totalThreads.toLocaleString()}
                  </div>
                  <p className="text-sm text-green-600/80 dark:text-green-400/80">
                    Active threads
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-950/20 dark:to-violet-950/20 hover:shadow-md transition-all duration-300">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wide">
                    Categories
                  </h3>
                  <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                    {Object.keys(stats.otherLabels).length}
                  </div>
                  <p className="text-sm text-purple-600/80 dark:text-purple-400/80">
                    Label system
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      {/* Email Management Section */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="text-2xl font-bold">
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                {activeTab === "sent" ? "Sent" : 
                 activeTab === "trash" ? "Trash" : 
                 activeTab === "spam" ? "Spam" : 
                 activeTab === "ai" ? "AI Dashboard" : "Inbox"}
              </span>
              <Badge
                variant="secondary"
                className="ml-3 bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 text-blue-700 dark:text-blue-300 border-0"
              >
                {filteredThreads.length} /{" "}
                {threadsDataSuccess?.totalThreads || 0}
              </Badge>
            </CardTitle>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-80">
                <Input
                  placeholder="🔍 Search conversations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-4 bg-gradient-to-r from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900 border-0 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800 placeholder:text-muted-foreground/70"
                />
              </div>
              <Button
                onClick={handleGetEmails}
                disabled={threadsLoading}
                variant="outline"
                size="sm"
                className="relative overflow-hidden bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 border-0 hover:shadow-md transition-all"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-r from-blue-200 to-purple-200 dark:from-blue-800 dark:to-purple-800 ${
                    threadsLoading ? "animate-pulse" : "opacity-0"
                  }`}
                ></div>
                <span className="relative z-10">
                  {threadsLoading ? "Refreshing..." : "Refresh"}
                </span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="grid grid-cols-1 lg:grid-cols-5 min-h-[600px]">
            {/* Email List */}
            <div className="lg:col-span-2 border-r">
              <div className="h-[600px] overflow-y-auto">
                <div className="p-4 space-y-1">
                  {threadsLoading && (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className="p-4 rounded-xl bg-gradient-to-r from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900 animate-pulse"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="h-4 bg-gradient-to-r from-slate-200 to-gray-300 dark:from-slate-700 dark:to-gray-600 rounded-full w-32"></div>
                              <div className="h-3 bg-gradient-to-r from-slate-200 to-gray-300 dark:from-slate-700 dark:to-gray-600 rounded-full w-16"></div>
                            </div>
                            <div className="h-5 bg-gradient-to-r from-slate-200 to-gray-300 dark:from-slate-700 dark:to-gray-600 rounded-full w-3/4"></div>
                            <div className="h-3 bg-gradient-to-r from-slate-200 to-gray-300 dark:from-slate-700 dark:to-gray-600 rounded-full w-full"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredThreads.map((thread: EmailThread) => {
                    // Check if the current selected message is part of this thread
                    const isActive =
                      selectedMessage &&
                      thread.messages.some((m) => m.id === selectedMessageId);
                    const senderName = thread.latestFrom.includes("<")
                      ? thread.latestFrom.split("<")[0].trim().replace(/"/g, "")
                      : thread.latestFrom;

                    return (
                      <div
                        key={thread.threadId}
                        className={`group relative p-4 rounded-xl transition-all duration-300 hover:shadow-md ${
                          isActive
                            ? "bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 shadow-md border border-blue-200 dark:border-blue-800"
                            : "hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 dark:hover:from-slate-900/50 dark:hover:to-gray-900/50"
                        }`}
                      >
                        {/* Action buttons that appear on hover */}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-1">
                          {/* Read/Unread actions for inbox and spam */}
                          {(activeTab === "inbox" || activeTab === "spam") && (
                            thread.hasUnread ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAsRead(thread.threadId);
                                }}
                                className="h-7 w-7 p-0 bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-800/30"
                                title="Mark as read"
                              >
                                <MailOpen className="h-3 w-3 text-green-700 dark:text-green-400" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAsUnread(thread.threadId);
                                }}
                                className="h-7 w-7 p-0 bg-orange-100 hover:bg-orange-200 dark:bg-orange-900/30 dark:hover:bg-orange-800/30"
                                title="Mark as unread"
                              >
                                <Mail className="h-3 w-3 text-orange-700 dark:text-orange-400" />
                              </Button>
                            )
                          )}

                          {/* Trash actions */}
                          {activeTab === "inbox" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTrashOperation(thread.threadId, 'move_to_trash');
                              }}
                              className="h-7 w-7 p-0 bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-800/30"
                              title="Move to trash"
                            >
                              <Trash2 className="h-3 w-3 text-red-700 dark:text-red-400" />
                            </Button>
                          )}

                          {activeTab === "trash" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTrashOperation(thread.threadId, 'restore_from_trash');
                              }}
                              className="h-7 w-7 p-0 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/30 dark:hover:bg-blue-800/30"
                              title="Restore from trash"
                            >
                              <RotateCcw className="h-3 w-3 text-blue-700 dark:text-blue-400" />
                            </Button>
                          )}

                          {/* Spam actions */}
                          {activeTab === "inbox" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSpamOperation(thread.threadId, 'mark_as_spam');
                              }}
                              className="h-7 w-7 p-0 bg-yellow-100 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:hover:bg-yellow-800/30"
                              title="Mark as spam"
                            >
                              <AlertTriangle className="h-3 w-3 text-yellow-700 dark:text-yellow-400" />
                            </Button>
                          )}

                          {activeTab === "spam" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSpamOperation(thread.threadId, 'unmark_as_spam');
                              }}
                              className="h-7 w-7 p-0 bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-800/30"
                              title="Not spam"
                            >
                              <RotateCcw className="h-3 w-3 text-green-700 dark:text-green-400" />
                            </Button>
                          )}
                        </div>

                        <button
                          onClick={() => {
                            // Select the latest message in the thread
                            const latestMessage = thread.messages[0]; // First message is latest due to sorting
                            handleGetFullMessage(latestMessage.id);
                          }}
                          className="w-full text-left"
                        >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold truncate bg-gradient-to-r from-slate-700 to-gray-600 dark:from-slate-300 dark:to-gray-400 bg-clip-text text-transparent">
                                  {senderName}
                                </p>
                                {thread.hasUnread && (
                                  <div className="w-2 h-2 bg-gradient-to-r from-orange-400 to-red-500 rounded-full animate-pulse flex-shrink-0"></div>
                                )}
                                {thread.messageCount > 1 && (
                                  <Badge
                                    variant="outline"
                                    className="text-xs px-2 py-0 h-5 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                                  >
                                    {thread.messageCount}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground flex-shrink-0 font-medium">
                              {thread.latestDate
                                ? new Date(
                                    thread.latestDate
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                  })
                                : ""}
                            </p>
                          </div>

                          <div className="space-y-2">
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">
                              {thread.subject || "(No Subject)"}
                            </p>
                            <p className="text-xs text-muted-foreground truncate leading-relaxed">
                              {sanitizeHtml(thread.snippet)}
                            </p>
                            {thread.messageCount > 1 && (
                              <div className="flex items-center gap-2 pt-1">
                                <div className="text-xs bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent font-medium">
                                  {thread.messageCount} messages
                                </div>
                                {thread.summary.unreadCount > 0 && (
                                  <>
                                    <span className="text-xs text-muted-foreground">
                                      •
                                    </span>
                                    <div className="text-xs bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent font-medium">
                                      {thread.summary.unreadCount} unread
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        </button>
                      </div>
                    );
                  })}

                  {filteredThreads.length === 0 && !threadsLoading && (
                    <div className="text-center py-16 space-y-4">
                      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-slate-100 to-gray-200 dark:from-slate-800 dark:to-gray-700 rounded-full flex items-center justify-center">
                        <div className="text-3xl">📭</div>
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold bg-gradient-to-r from-slate-700 to-gray-600 dark:from-slate-300 dark:to-gray-400 bg-clip-text text-transparent">
                          No conversations found
                        </h3>
                        <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
                          {search
                            ? "Try a different search term"
                            : "Your inbox appears to be empty or try refreshing"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Email Content */}
            <div className="lg:col-span-3">
              {!selectedMessage && !messageLoading && (
                <div className="h-[600px] flex items-center justify-center p-8">
                  <div className="text-center space-y-6">
                    <div className="w-32 h-32 mx-auto bg-gradient-to-br from-blue-50 via-purple-50 to-indigo-50 dark:from-blue-950/30 dark:via-purple-950/30 dark:to-indigo-950/30 rounded-full flex items-center justify-center shadow-lg">
                      <div className="text-5xl animate-bounce">💬</div>
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                        Ready to dive into your emails?
                      </h3>
                      <p className="text-muted-foreground max-w-md mx-auto leading-relaxed">
                        Select any conversation from the left to start reading
                        and managing your messages
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {messageLoading && (
                <div className="h-[600px] flex items-center justify-center">
                  <div className="text-center space-y-6">
                    <div className="relative w-20 h-20 mx-auto">
                      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 via-purple-500 to-indigo-500 animate-spin"></div>
                      <div className="absolute inset-2 rounded-full bg-background"></div>
                      <div className="absolute inset-4 rounded-full bg-gradient-to-r from-blue-400 via-purple-500 to-indigo-500 animate-pulse"></div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-lg font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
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
                <div className="h-[600px] overflow-y-auto">
                  {(() => {
                    const headers = extractHeaders(selectedMessage);
                    const { text, html } = extractEmailBody(selectedMessage);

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
                      <div className="p-6 space-y-6">
                        {/* Email Header */}
                        <div className="space-y-6">
                          {/* Auto-mark timer indicator */}
                          {autoMarkTimerActive && selectedMessage.labelIds?.includes('UNREAD') && (
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-xl p-3 border border-blue-200 dark:border-blue-800">
                              <div className="flex items-center gap-3">
                                <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                                <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
                                  Will automatically mark as read in 5 seconds...
                                </p>
                              </div>
                            </div>
                          )}
                          
                          <div className="text-center space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <h1 className="text-2xl font-bold leading-tight bg-gradient-to-r from-slate-800 to-gray-700 dark:from-slate-200 dark:to-gray-300 bg-clip-text text-transparent">
                                  {headers.subject || "(No Subject)"}
                                </h1>
                              </div>
                              <div className="flex gap-2">
                                {selectedMessage.labelIds?.includes('UNREAD') ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => selectedMessage.threadId && handleMarkAsRead(selectedMessage.threadId)}
                                    className="bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-800/30 border-green-200 dark:border-green-800"
                                  >
                                    <MailOpen className="h-4 w-4 mr-2 text-green-700 dark:text-green-400" />
                                    Mark as Read
                                  </Button>
                                ) : (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => selectedMessage.threadId && handleMarkAsUnread(selectedMessage.threadId)}
                                    className="bg-orange-50 hover:bg-orange-100 dark:bg-orange-900/20 dark:hover:bg-orange-800/30 border-orange-200 dark:border-orange-800"
                                  >
                                    <Mail className="h-4 w-4 mr-2 text-orange-700 dark:text-orange-400" />
                                    Mark as Unread
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="bg-gradient-to-br from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900 rounded-2xl p-6 space-y-4 border-0 shadow-sm">
                            <div className="grid gap-4">
                              <div className="space-y-2">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                  👤 From
                                </div>
                                <p className="font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                  {headers.from}
                                </p>
                              </div>

                              {headers.to && (
                                <div className="space-y-2">
                                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    📧 To
                                  </div>
                                  <p className="text-slate-600 dark:text-slate-400 truncate">
                                    {headers.to}
                                  </p>
                                </div>
                              )}

                              <div className="space-y-2">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                  📅 Received
                                </div>
                                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                  {headers.date
                                    ? new Date(headers.date).toLocaleDateString(
                                        "en-US",
                                        {
                                          weekday: "long",
                                          year: "numeric",
                                          month: "long",
                                          day: "numeric",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        }
                                      )
                                    : "Unknown"}
                                </p>
                              </div>

                              {/* Show conversation indicator if this email has threads */}
                              {hasConversation && (
                                <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                                  <div className="space-y-2">
                                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                      💬 Thread
                                    </div>
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30">
                                      <span className="text-sm font-medium bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                        {threadMessages.length} messages in
                                        conversation
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Image Loading Controls */}
                        {hasBlockedImages && (
                          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950/20 dark:via-orange-950/20 dark:to-yellow-950/20 rounded-2xl p-5 border-0 shadow-sm">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="text-2xl">🖼️</div>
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
                                className="bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border-0 text-amber-700 dark:text-amber-300 hover:shadow-md transition-all"
                              >
                                {shouldLoadImages
                                  ? "🔒 Block Images"
                                  : "🔓 Load Images"}
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Email Body */}
                        <div className="space-y-4">
                          <div className="text-center">
                            <h3 className="text-lg font-semibold bg-gradient-to-r from-slate-700 to-gray-600 dark:from-slate-300 dark:to-gray-400 bg-clip-text text-transparent">
                              📄 Message Content
                            </h3>
                          </div>
                          <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-950 dark:to-gray-950 rounded-2xl overflow-hidden border-0 shadow-lg relative">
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
                                  <pre className="whitespace-pre-wrap font-sans text-base leading-relaxed text-slate-700 dark:text-slate-300">
                                    {text}
                                  </pre>
                                )}
                              </div>
                              
                              {/* Floating Read/Unread Toggle Button */}
                              <div className="absolute bottom-4 right-4 z-10 opacity-80 hover:opacity-100 transition-opacity duration-200">
                                <div className="group">
                                  {selectedMessage.labelIds?.includes('UNREAD') ? (
                                    <Button
                                      onClick={() => {
                                        clearAutoMarkAsReadTimer(); // Clear auto-timer if user manually marks
                                        selectedMessage.threadId && handleMarkAsRead(selectedMessage.threadId);
                                      }}
                                      className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm border border-green-400/30 hover:scale-105"
                                      size="sm"
                                      title={autoMarkTimerActive ? "Will auto-mark in 5s, or click to mark now" : "Mark this email as read"}
                                    >
                                      <MailOpen className="h-4 w-4 mr-2" />
                                      Mark as Read
                                      {autoMarkTimerActive && (
                                        <div className="ml-2 w-2 h-2 bg-white rounded-full animate-pulse"></div>
                                      )}
                                    </Button>
                                  ) : (
                                    <Button
                                      onClick={() => selectedMessage.threadId && handleMarkAsUnread(selectedMessage.threadId)}
                                      className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm border border-orange-400/30 hover:scale-105"
                                      size="sm"
                                      title="Mark this email as unread"
                                    >
                                      <Mail className="h-4 w-4 mr-2" />
                                      Mark as Unread
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Attachments Section */}
                        {(() => {
                          const attachments =
                            extractAttachments(selectedMessage);
                          if (attachments.length === 0) {
                            return (
                              <div className="space-y-4">
                                <div className="text-center">
                                  <h3 className="text-lg font-semibold bg-gradient-to-r from-slate-700 to-gray-600 dark:from-slate-300 dark:to-gray-400 bg-clip-text text-transparent">
                                    📎 Attachments
                                  </h3>
                                </div>
                                <div className="bg-gradient-to-br from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900 rounded-2xl p-6 text-center border-0 shadow-sm">
                                  <div className="space-y-3">
                                    <div className="text-4xl">📄</div>
                                    <p className="text-sm text-muted-foreground">
                                      No attachments found
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-4">
                              <div className="text-center">
                                <h3 className="text-lg font-semibold bg-gradient-to-r from-slate-700 to-gray-600 dark:from-slate-300 dark:to-gray-400 bg-clip-text text-transparent">
                                  📎 Attachments ({attachments.length})
                                </h3>
                              </div>
                              <div className="bg-gradient-to-br from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900 rounded-2xl p-6 border-0 shadow-sm">
                                <div className="grid gap-4">
                                  {attachments.map((attachment, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-slate-800 shadow-sm hover:shadow-md transition-all duration-300 border border-slate-200 dark:border-slate-700"
                                    >
                                      <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-xl flex items-center justify-center">
                                          <span className="text-xl">📄</span>
                                        </div>
                                        <div className="space-y-1">
                                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                            {attachment.filename}
                                          </p>
                                          <p className="text-xs text-muted-foreground">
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
                                        className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 border-0 text-blue-600 dark:text-blue-400 hover:shadow-md transition-all"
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
                          <div className="space-y-6 mt-8 pt-8 border-t border-slate-200 dark:border-slate-700">
                            <div className="text-center">
                              <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                                💬 Conversation Thread
                              </h3>
                              <p className="text-sm text-muted-foreground mt-1">
                                {threadMessages.length} messages in this
                                conversation
                              </p>
                            </div>

                            <div className="space-y-4 max-h-96 overflow-y-auto">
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
                                      className={`rounded-2xl p-5 transition-all duration-300 shadow-sm hover:shadow-md ${
                                        isCurrentMessage
                                          ? "bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 border border-blue-200 dark:border-blue-800"
                                          : isUnread
                                          ? "bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border border-orange-200 dark:border-orange-800"
                                          : "bg-gradient-to-br from-slate-50 to-gray-100 dark:from-slate-900 dark:to-gray-900 border-0"
                                      }`}
                                    >
                                      <div className="flex items-start justify-between mb-3">
                                        <div className="space-y-1">
                                          <p className="text-sm font-bold bg-gradient-to-r from-slate-700 to-gray-600 dark:from-slate-300 dark:to-gray-400 bg-clip-text text-transparent">
                                            {senderName}
                                          </p>
                                          <p className="text-xs text-muted-foreground font-medium">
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
                                            <Badge className="text-xs bg-gradient-to-r from-blue-500 to-purple-500 text-white border-0">
                                              📍 Current
                                            </Badge>
                                          )}
                                          {isUnread && (
                                            <div className="w-3 h-3 bg-gradient-to-r from-orange-400 to-red-500 rounded-full animate-pulse"></div>
                                          )}
                                        </div>
                                      </div>

                                      {message.subject &&
                                        message.subject !== headers.subject && (
                                          <p className="text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                                            {message.subject}
                                          </p>
                                        )}

                                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                                        {sanitizeHtml(message.snippet)}
                                      </p>

                                      {!isCurrentMessage && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            handleGetFullMessage(message.id)
                                          }
                                          className="text-xs h-7 bg-gradient-to-r from-slate-100 to-gray-200 dark:from-slate-800 dark:to-gray-700 hover:shadow-md transition-all border-0"
                                        >
                                          👁️ View Message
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
        </CardContent>
      </Card>
      
      {/* Toast Notifications */}
      <Toaster position="bottom-right" richColors />
    </div>
  );
}
