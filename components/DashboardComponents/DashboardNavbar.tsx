"use client";

import { Sun, Moon, Compass as Compose } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

interface NavbarProps {
  selectedCategory?: {
    id: string;
    name: string;
    count: number;
  } | null;
  totalMails: number;
  mail:string;
  onComposeClick?: () => void;
}

export default function DashboardNavbar({
  selectedCategory,
  totalMails,
  mail,
  onComposeClick,
}: NavbarProps) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem("theme");
    const systemDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const shouldBeDark = savedTheme === "dark" || (!savedTheme && systemDark);

    setIsDark(shouldBeDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    document.documentElement.classList.toggle("dark", newIsDark);
    localStorage.setItem("theme", newIsDark ? "dark" : "light");
  };

  if (!mounted) {
    return (
      <nav className="sticky top-0 z-50 border-b border-border bg-background backdrop-blur">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-lg font-semibold text-muted-foreground">
                Dashboard -{mail}
              </span>
              <span className="text-sm text-muted-foreground">
                {totalMails} total emails
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={onComposeClick}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-4 py-2 text-sm shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Compose className="w-4 h-4 mr-2" />
                Compose
              </Button>
              <div className="w-10 h-10"></div>
            </div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background backdrop-blur">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex flex-col items-start">
            <span className="text-lg font-semibold text-foreground">
              Dashboard - {mail}
            </span>
            <span className="text-sm text-muted-foreground">
              {selectedCategory
                ? `${selectedCategory.count} total emails`
                : `${totalMails} total emails`}
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            <Button
              onClick={onComposeClick}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-4 py-2 text-sm shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Compose className="w-4 h-4 mr-2" />
              Compose
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={`Switch to ${isDark ? "light" : "dark"} mode`}
            >
              {isDark ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
