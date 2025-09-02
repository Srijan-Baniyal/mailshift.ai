'use client';

import { NotSignedUp } from "@/components/NotSignedUp";
import { useAuth } from "@clerk/nextjs";
import { SignIn } from "@clerk/nextjs";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSignedIn, isLoaded } = useAuth();

  // Show loading state while authentication is being checked
  if (!isLoaded) {
    return <div>Loading...</div>;
  }

  // Show sign-in component if user is not authenticated
  if (!isSignedIn) {
    return (
      <>
      <NotSignedUp />
      </>
    );
  }

  // Show dashboard content if user is authenticated
  return (
    <>
      <div>{children}</div>
    </>
  );
}
