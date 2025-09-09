"use client";

import { NotSignedUp } from "@/components/NotSignedUp";
import { useAuth } from "@clerk/nextjs";
import {
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";
import AppSidebar from "@/components/dashboard_components/AppSidebar";
import { useState, cloneElement, isValidElement } from "react";
import KBar from "@/components/kbar";
import Header from "@/components/dashboard_components/Header";
import { ActiveThemeProvider } from "@/components/ActiveTheme";
import { useTheme } from "next-themes";

export default function DashboardLayout({
  activeThemeValue,
  children,
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  const { isSignedIn, isLoaded } = useAuth();
  const [activeTab, setActiveTab] = useState("inbox");
  const { resolvedTheme } = useTheme();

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
    <ActiveThemeProvider initialTheme={activeThemeValue}>
      <KBar>
        <SidebarProvider>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <SidebarInset className="flex-1">
              <div className="flex flex-col h-full">
                {/* Header */}
                <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                </header>

                {/* Main Content */}
                <main className="flex-1 overflow-auto p-6">
                  <Header />
                  {isValidElement(children)
                    ? cloneElement(children as React.ReactElement<any>, {
                        activeTab,
                        onTabChange: setActiveTab,
                      })
                    : children}
                </main>
              </div>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </KBar>
    </ActiveThemeProvider>
  );
}
