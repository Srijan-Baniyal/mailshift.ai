"use client";

import { SignOutButton, useClerk } from "@clerk/nextjs";
import {
  useMessagesWithMetadata,
  useFullMessage,
  useGmailStats,
} from "@/lib/queries";
import { useMemo, useState } from "react";
import { useTheme } from "next-themes";
import sanitizeHtml from "sanitize-html";
import AskGPT from "@/components/AskGPT";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  BarChart3,
  Image,
  X,
  Settings,
  LogOut,
  Star,
  Clock,
  ArrowUpRight
} from "lucide-react";
import Try from "@/components/Try";

export default function Dashboard() {
  const clerk = useClerk();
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

  const handleGetEmails = () => {
    setSelectedMessageId(null);
    refetchMessages();
  };

  const handleGetFullMessage = (messageId: string) => {
    setSelectedMessageId(messageId);
  };
  const error =
    statsError?.message ||
    messagesError?.message ||
    messageError?.message ||
    "";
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <div className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Mail className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">MailShift</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Gmail Analytics Dashboard</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                <User className="w-4 h-4" />
                <span>Welcome, {clerk.user?.fullName}!</span>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Button>
                <SignOutButton>
                  <Button variant="outline" size="sm">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </SignOutButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading States */}
        {statsLoading && (
          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="animate-spin rounded-full w-6 h-6 border-2 border-blue-600 border-t-transparent"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading Gmail statistics...</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error States */}
        {statsError && (
          <Card className="mb-8 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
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

        {/* Stats Cards */}
        {stats && (
          <div className="mb-8 space-y-6">
            {/* Main Stats Grid */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Inbox Overview</h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">Your Gmail analytics at a glance</p>
                </div>
                <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  Live Data
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card className="group hover:shadow-lg transition-all duration-200 border-l-4 border-l-blue-500">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total Messages</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                          {stats.inbox.totalMessages.toLocaleString()}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Mail className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="group hover:shadow-lg transition-all duration-200 border-l-4 border-l-purple-500">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total Threads</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                          {stats.inbox.totalThreads.toLocaleString()}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <MessageSquare className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="group hover:shadow-lg transition-all duration-200 border-l-4 border-l-orange-500">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Unread</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                          {stats.inbox.unreadMessages.toLocaleString()}
                        </p>
                        <p className="text-xs text-orange-600 dark:text-orange-400 font-medium">
                          {stats.inbox.unreadPercentage}% of total
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="group hover:shadow-lg transition-all duration-200 border-l-4 border-l-green-500">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Read Messages</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                          {stats.inbox.readMessages.toLocaleString()}
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                          {stats.inbox.readPercentage}% of total
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <BarChart3 className="w-6 h-6 text-green-600 dark:text-green-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Detailed Info Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Inbox Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <div className="w-5 h-5 bg-blue-100 dark:bg-blue-900/30 rounded flex items-center justify-center">
                      <Mail className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span>Inbox Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Label ID:</span>
                      <p className="font-mono text-xs mt-1 text-gray-900 dark:text-gray-100">{stats.inbox.labelInfo.id}</p>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Label Type:</span>
                      <p className="font-semibold mt-1 text-gray-900 dark:text-gray-100">{stats.inbox.labelInfo.type}</p>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">List Visibility:</span>
                      <Badge variant="outline" className="mt-1">{stats.inbox.labelInfo.listVisibility}</Badge>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Message Visibility:</span>
                      <Badge variant="outline" className="mt-1">{stats.inbox.labelInfo.messageVisibility}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Other Labels */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <div className="w-5 h-5 bg-purple-100 dark:bg-purple-900/30 rounded flex items-center justify-center">
                      <MessageSquare className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                    </div>
                    <span>Other Labels</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {Object.entries(stats.otherLabels).map(
                      ([labelId, labelData]: [string, any]) => (
                        <div
                          key={labelId}
                          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {labelData.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 dark:text-gray-100">{labelData.name}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {labelData.threadsTotal} threads
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900 dark:text-gray-100">{labelData.messagesTotal}</p>
                            <p className="text-xs text-orange-600 dark:text-orange-400">
                              {labelData.messagesUnread} unread
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Email Section Header & Controls */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Email Messages</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Browse and manage your inbox</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by subject, sender, or snippet..."
                className="pl-10"
              />
            </div>
            <Button 
              onClick={handleGetEmails} 
              disabled={messagesLoading}
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`w-4 h-4 ${messagesLoading ? 'animate-spin' : ''}`} />
              <span>{messagesLoading ? "Refreshing..." : "Refresh"}</span>
            </Button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <Card className="mb-6 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                  <X className="w-4 h-4 text-red-600 dark:text-red-400" />
                </div>
                <p className="text-red-700 dark:text-red-400">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Email List & Viewer */}
        {gmailData && (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
            {/* Email List */}
            <Card className="xl:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Inbox</CardTitle>
                  <Badge variant="secondary">
                    {filteredMessages.length} of {gmailData.messages?.length || 0}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[600px]">
                  <div className="divide-y divide-gray-100 dark:divide-gray-800">
                    {messagesLoading && (
                      <div className="p-4 space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="space-y-2">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                            <Skeleton className="h-3 w-full" />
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
                          className={`w-full text-left p-4 transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                            isActive
                              ? "bg-blue-50 dark:bg-blue-950/30 border-r-2 border-r-blue-500"
                              : ""
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2 min-w-0 flex-1">
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                                    {senderName}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2 flex-shrink-0">
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  {message.date
                                    ? new Date(message.date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric'
                                      })
                                    : ""}
                                </div>
                                {isActive && <ArrowUpRight className="w-3 h-3 text-blue-500" />}
                              </div>
                            </div>
                            
                            <div className="space-y-1">
                              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 line-clamp-1">
                                {message.subject || "(No Subject)"}
                              </h3>
                              <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                                {sanitizeHtml(message.snippet)}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                    {filteredMessages.length === 0 && !messagesLoading && (
                      <div className="p-8 text-center">
                        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Search className="w-8 h-8 text-gray-400" />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400">No messages match your search</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Try adjusting your search terms</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Email Viewer Placeholder */}
            <div className="xl:col-span-3">
              {!selectedMessage && !messageLoading && (
                <Card className="h-[600px]">
                  <CardContent className="h-full flex items-center justify-center">
                    <div className="text-center space-y-4">
                      <div className="w-20 h-20 bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center mx-auto">
                        <Mail className="w-10 h-10 text-gray-400" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Select an email to read</h3>
                        <p className="text-gray-500 dark:text-gray-400">Choose a message from your inbox to view its contents</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Message Loading State */}
        {messageLoading && (
          <div className="xl:col-span-3">
            <Card className="h-[600px]">
              <CardContent className="h-full flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="animate-spin rounded-full w-12 h-12 border-2 border-blue-600 border-t-transparent mx-auto"></div>
                  <p className="text-gray-600 dark:text-gray-400">Loading message...</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Email Viewer */}
        {selectedMessage && (
          <div className="xl:col-span-3">
            <Card className="h-[600px] flex flex-col">
              <CardHeader className="flex-shrink-0 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <Mail className="w-5 h-5 text-blue-600" />
                    <span>Email Details</span>
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedMessageId(null)}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Close
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="flex-1 overflow-hidden">
                <ScrollArea className="h-full">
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

                      // Update blocked images count when it changes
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
                          <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                              {headers.subject || "(No Subject)"}
                            </h1>
                          </div>
                          
                          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 space-y-3">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                                {headers.from.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <User className="w-4 h-4 text-gray-500" />
                                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">From:</span>
                                </div>
                                <p className="font-semibold text-gray-900 dark:text-gray-100">{headers.from}</p>
                              </div>
                            </div>
                            
                            {headers.to && (
                              <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                                  <Mail className="w-5 h-5 text-gray-500" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">To:</span>
                                  </div>
                                  <p className="text-gray-900 dark:text-gray-100">{headers.to}</p>
                                </div>
                              </div>
                            )}
                            
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                                <Calendar className="w-5 h-5 text-gray-500" />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Date:</span>
                                </div>
                                <p className="text-gray-900 dark:text-gray-100">
                                  {headers.date
                                    ? new Date(headers.date).toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })
                                    : "Unknown"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Image Loading Controls */}
                        {hasBlockedImages && (
                          <Card className="border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                                    <Image className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                  </div>
                                  <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                                    Images have been blocked for privacy
                                  </span>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setShouldLoadImages(!shouldLoadImages)}
                                  className="border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30"
                                >
                                  {shouldLoadImages ? "Block Images" : "Load Images"}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        )}

                        {/* Email Body */}
                        <div>
                          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3 flex items-center space-x-2">
                            <MessageSquare className="w-4 h-4" />
                            <span>Message Content</span>
                          </h3>
                          <Card>
                            <CardContent className="p-6">
                              <div className="prose dark:prose-invert max-w-none">
                                {processedHtml ? (
                                  <div
                                    dangerouslySetInnerHTML={{ __html: processedHtml }}
                                  />
                                ) : (
                                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                                    {text}
                                  </pre>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      </div>
                    );
                  })()}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <Try />
    </div>
  );
}
