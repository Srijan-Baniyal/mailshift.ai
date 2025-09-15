"use client";


import EmailDashboard from "@/components/DashboardComponents/EmailDashboard";
import { useDraftThreads } from "@/lib/queries";

export default function DraftsPage() {
  const {
    data: draftsData,
    isLoading: draftsLoading,
    refetch: refetchDrafts,
  } = useDraftThreads();

  return (
    <EmailDashboard
      threadsData={draftsData}
      threadsLoading={draftsLoading}
      refetchThreads={refetchDrafts}
      title="Drafts"
      activeTab="drafts"
    />
  );
}