'use client';

import { NotSignedUp } from "@/components/NotSignedUp";
import { useAuth } from "@clerk/nextjs";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useState, cloneElement, isValidElement } from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSignedIn, isLoaded } = useAuth();
  const [activeTab, setActiveTab] = useState("inbox");

  // Show loading state while authentication is being checked
  if (!isLoaded) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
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
    <SidebarProvider>
      <div className="flex h-screen w-full">
        <AppSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <SidebarInset className="flex-1">
          <div className="flex flex-col h-full">
            {/* Header */}
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container flex h-14 items-center">
                <div className="mr-4 flex">
                  <SidebarTrigger />
                </div>
                <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                  <div className="w-full flex-1 md:w-auto md:flex-none">
                    {/* Search can be added here */}
                  </div>
                </div>
              </div>
            </header>
            
            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {isValidElement(children) 
                ? cloneElement(children as React.ReactElement<any>, { 
                    activeTab, 
                    onTabChange: setActiveTab 
                  })
                : children}
            </main>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
