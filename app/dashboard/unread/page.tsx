"use client";


import EmailDashboard from "@/components/dashboard_components/EmailDashboard";
import { useUnreadThreads } from "@/lib/queries";

export default function UnreadPage() {
  const {
    data: unreadData,
    isLoading: unreadLoading,
    refetch: refetchUnread,
  } = useUnreadThreads();

  return (
    <EmailDashboard
      threadsData={unreadData}
      threadsLoading={unreadLoading}
      refetchThreads={() => refetchUnread()}
      title="Unread"
      activeTab="unread"
    />
  );
}