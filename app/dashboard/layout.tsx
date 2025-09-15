"use client";

import { NotSignedUp } from "@/components/Auth/NotSignedUp";
import { useAuth } from "@clerk/nextjs";
import { useState, cloneElement, isValidElement } from "react";

export default function DashboardLayout({
  children,
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  const { isSignedIn, isLoaded } = useAuth();
  const [activeTab, setActiveTab] = useState("inbox");

  // Show loading state while authentication is being checked
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    );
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
      {/* Main Content */}
      <main className="">
        {isValidElement(children)
          ? cloneElement(children as React.ReactElement<any>, {
              activeTab,
              onTabChange: setActiveTab,
            })
          : children}
      </main>
    </>
  );
}
