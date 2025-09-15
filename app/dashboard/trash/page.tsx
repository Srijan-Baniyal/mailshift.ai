"use client";

import EmailDashboard from "@/components/DashboardComponents/EmailDashboard";
import { useTrashThreads } from "@/lib/queries";

export default function TrashPage() {
  const {
    data: trashData,
    isLoading: trashLoading,
    refetch: refetchTrash,
  } = useTrashThreads();

  return (
    <EmailDashboard
      threadsData={trashData}
      threadsLoading={trashLoading}
      refetchThreads={refetchTrash}
      title="Trash"
      activeTab="trash"
    />
  );
}