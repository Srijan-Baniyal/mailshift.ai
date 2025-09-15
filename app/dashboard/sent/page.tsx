"use client";

import EmailDashboard from "@/components/DashboardComponents/EmailDashboard";
import { useSentThreads } from "@/lib/queries";

export default function SentPage() {
  const {
    data: sentData,
    isLoading: sentLoading,
    refetch: refetchSent,
  } = useSentThreads();

  return (
    <EmailDashboard
      threadsData={sentData}
      threadsLoading={sentLoading}
      refetchThreads={refetchSent}
      title="Sent"
      activeTab="sent"
    />
  );
}