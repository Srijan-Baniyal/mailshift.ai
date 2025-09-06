"use client";

import { useClerk } from "@clerk/nextjs";
import {
  useMessagesWithMetadata,
  useFullMessage,
  useGmailStats,
  useDailyGmailStats,
} from "@/lib/queries";
import { useMemo, useState } from "react";
import { useTheme } from "next-themes";
import sanitizeHtml from "sanitize-html";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { Skeleton } from "@/components/ui/skeleton";
import {
  extractEmailBody,
  extractHeaders,
  processEmailHtml,
} from "@/lib/EmailUtils";
import {
  Mail,
  Search,
  RefreshCw,
  User,
  Calendar,
  MessageSquare,
  Image,
  X,
  Inbox,
  FileText,
} from "lucide-react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Try from "@/components/Try";

export default function Dashboard() {
  const { theme } = useTheme();
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null
  );
  const [shouldLoadImages, setShouldLoadImages] = useState(false);
  const [blockedImagesCount, setBlockedImagesCount] = useState(0);
  const [search, setSearch] = useState("");
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useGmailStats();
  const {
    data: messagesData,
    isLoading: messagesLoading,
    error: messagesError,
    refetch: refetchMessages,
  } = useMessagesWithMetadata();
  const {
    data: selectedMessageData,
    isLoading: messageLoading,
    error: messageError,
  } = useFullMessage(selectedMessageId || "", !!selectedMessageId);
  const {
    data: dailyStats,
    isLoading: dailyStatsLoading,
    error: dailyStatsError,
  } = useDailyGmailStats();

  const handleGetEmails = () => {
    setSelectedMessageId(null);
    refetchMessages();
  };

  const handleGetFullMessage = (messageId: string) => {
    setSelectedMessageId(messageId);
  };

  const gmailData = messagesData?.success ? messagesData.data : null;
  const filteredMessages = useMemo(() => {
    if (!gmailData?.messages) return [] as any[];
    const q = search.trim().toLowerCase();
    if (!q) return gmailData.messages;
    return gmailData.messages.filter((m: any) => {
      const hay = `${m.subject} ${m.from} ${m.snippet}`.toLowerCase();
      return hay.includes(q);
    });
  }, [gmailData, search]);
  const selectedMessage = selectedMessageData?.success
    ? selectedMessageData.data
    : null;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border rounded-md shadow-lg p-3">
          <p className="text-sm font-medium">{`Date: ${label}`}</p>
          <p className="text-sm text-muted-foreground">{`Emails: ${payload[0].value}`}</p>
        </div>
      );
    }

    return null;
  };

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
          <Button variant="outline" size="sm">
            <RefreshCw
              className={`w-4 h-4 ${messagesLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Loading States */}
      {statsLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full w-6 h-6 border-2 border-primary border-t-transparent"></div>
              <p className="text-muted-foreground">
                Loading Gmail statistics...
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error States */}
      {statsError && (
        <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                <X className="w-4 h-4 text-red-600 dark:text-red-400" />
              </div>
              <p className="text-red-700 dark:text-red-400">
                Error loading stats: {statsError.message}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Overview */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Messages
              </CardTitle>
              <Inbox className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.inbox.totalMessages.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.inbox.readMessages.toLocaleString()} read
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Unread Messages
              </CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.inbox.unreadMessages.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.inbox.unreadPercentage}% of total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Threads
              </CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.inbox.totalThreads.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Active conversations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Labels</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Object.keys(stats.otherLabels).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Organized categories
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Daily Stats Chart */}
      {dailyStats && (
        <Card>
          <CardHeader>
            <CardTitle>Emails Per Day (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyStats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  fill={theme === "dark" ? "#818cf8" : "#4f46e5"}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Email Management Section */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Inbox
              <Badge variant="secondary" className="ml-2">
                {filteredMessages.length} of {gmailData?.messages?.length || 0}
              </Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-80">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search emails..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button
                onClick={handleGetEmails}
                disabled={messagesLoading}
                variant="outline"
                size="sm"
              >
                <RefreshCw
                  className={`h-4 w-4 ${messagesLoading ? "animate-spin" : ""}`}
                />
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
                  {messagesLoading && (
                    <div className="space-y-3">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center gap-3 p-3">
                          <Skeleton className="h-10 w-10 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredMessages.map((message: any) => {
                    const isActive = selectedMessageId === message.id;
                    const senderName = message.from.includes("<")
                      ? message.from.split("<")[0].trim().replace(/"/g, "")
                      : message.from;

                    return (
                      <button
                        key={message.id}
                        onClick={() => handleGetFullMessage(message.id)}
                        className={`w-full text-left p-3 rounded-lg transition-all hover:bg-muted/50 ${
                          isActive ? "bg-muted ring-2 ring-primary/20" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-sm font-medium">
                              {senderName.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm font-medium truncate pr-2">
                                {senderName}
                              </p>
                              <p className="text-xs text-muted-foreground flex-shrink-0">
                                {message.date
                                  ? new Date(message.date).toLocaleDateString(
                                      "en-US",
                                      {
                                        month: "short",
                                        day: "numeric",
                                      }
                                    )
                                  : ""}
                              </p>
                            </div>
                            <p className="text-sm font-medium truncate mb-1">
                              {message.subject || "(No Subject)"}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {sanitizeHtml(message.snippet)}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {filteredMessages.length === 0 && !messagesLoading && (
                    <div className="text-center py-12">
                      <Mail className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-sm font-medium mb-2">
                        No emails found
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Try adjusting your search or refresh your inbox.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Email Content */}
            <div className="lg:col-span-3">
              {!selectedMessage && !messageLoading && (
                <div className="h-[600px] flex items-center justify-center p-8">
                  <div className="text-center space-y-4">
                    <Mail className="mx-auto h-16 w-16 text-muted-foreground" />
                    <div>
                      <h3 className="text-lg font-semibold mb-2">
                        Select an email to read
                      </h3>
                      <p className="text-muted-foreground">
                        Choose a message from your inbox to view its contents
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {messageLoading && (
                <div className="h-[600px] flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                    <p className="text-sm text-muted-foreground">
                      Loading message...
                    </p>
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
                        <div className="space-y-4">
                          <h1 className="text-xl font-bold leading-tight">
                            {headers.subject || "(No Subject)"}
                          </h1>

                          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                <span className="text-sm font-medium">
                                  {headers.from.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm font-medium text-muted-foreground">
                                    From:
                                  </span>
                                </div>
                                <p className="font-medium truncate">
                                  {headers.from}
                                </p>
                              </div>
                            </div>

                            {headers.to && (
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-muted/50 rounded-full flex items-center justify-center">
                                  <Mail className="h-5 w-5 text-muted-foreground" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="text-sm font-medium text-muted-foreground mb-1 block">
                                    To:
                                  </span>
                                  <p className="truncate">{headers.to}</p>
                                </div>
                              </div>
                            )}

                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-muted/50 rounded-full flex items-center justify-center">
                                <Calendar className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div className="flex-1">
                                <span className="text-sm font-medium text-muted-foreground mb-1 block">
                                  Date:
                                </span>
                                <p className="text-sm">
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
                            </div>
                          </div>
                        </div>

                        {/* Image Loading Controls */}
                        {hasBlockedImages && (
                          <div className="border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                                  <Image className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                </div>
                                <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                                  Images blocked for privacy
                                </span>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setShouldLoadImages(!shouldLoadImages)
                                }
                                className="border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30"
                              >
                                {shouldLoadImages
                                  ? "Block Images"
                                  : "Load Images"}
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Email Body */}
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="h-4 w-4 text-muted-foreground" />
                            <h3 className="text-sm font-semibold text-muted-foreground">
                              Message Content
                            </h3>
                          </div>
                          <div className="border rounded-lg overflow-hidden">
                            <div className="p-6">
                              <div className="prose dark:prose-invert max-w-none prose-sm">
                                {processedHtml ? (
                                  <div
                                    dangerouslySetInnerHTML={{
                                      __html: processedHtml,
                                    }}
                                  />
                                ) : (
                                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                                    {text}
                                  </pre>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      <Try />
    </div>
  );
}
