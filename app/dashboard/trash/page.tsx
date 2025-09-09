"use client";

import EmailDashboard from "@/components/dashboard_components/EmailDashboard";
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