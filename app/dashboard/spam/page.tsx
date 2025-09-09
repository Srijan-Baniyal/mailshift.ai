"use client";

import EmailDashboard from "@/components/dashboard_components/EmailDashboard";
import { useSpamThreads } from "@/lib/queries";

export default function SpamPage() {
  const {
    data: spamData,
    isLoading: spamLoading,
    refetch: refetchSpam,
  } = useSpamThreads();

  return (
    <EmailDashboard
      threadsData={spamData}
      threadsLoading={spamLoading}
      refetchThreads={refetchSpam}
      title="Spam"
      activeTab="spam"
    />
  );
}