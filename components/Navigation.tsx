"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";

const navigationItems = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Blogs" , href: "/blogs" },
  { name: "Contact", href: "mailto:john.rambo.9901@gmail.com" },
];

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const { isSignedIn, isLoaded } = useAuth();

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 hidden md:block">
        <div className="bg-card/80 backdrop-blur-md border-b border-border/50 px-6 py-4 shadow-lg shadow-black/5">
          <div className="max-w-7xl mx-auto flex items-center justify-between relative">
            <div className="text-lg font-semibold text-foreground">
              <Link href="/">Mailshift.ai</Link>
            </div>

            <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center space-x-8">
              {navigationItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-200 group"
                >
                  <span className="relative overflow-hidden inline-block h-5">
                    <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full group-active:-translate-y-full">
                      {item.name}
                    </span>
                    <span className="absolute top-full left-0 inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full group-active:-translate-y-full">
                      {item.name}
                    </span>
                  </span>
                </Link>
              ))}
            </div>

            <div className="flex items-center space-x-3">
              {!isLoaded ? (
                // Loading state
                <div className="flex items-center space-x-3">
                  <div className="w-16 h-8 bg-muted rounded animate-pulse" />
                  <div className="w-20 h-8 bg-muted rounded-full animate-pulse" />
                </div>
              ) : isSignedIn ? (
                // Authenticated user - show Dashboard
                <Link href="/dashboard">
                  <Button
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6"
                  >
                    Dashboard
                  </Button>
                </Link>
              ) : (
                // Unauthenticated user - show Sign In and Sign Up
                <>
                  <Link href="/signin">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-primary"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6"
                    >
                      Sign Up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 md:hidden">
        <div className="bg-card/80 backdrop-blur-md border-b border-border/50 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold text-foreground text-center">
              Mailshift.ai
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2"
            >
              {isOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>

        <div
          className={cn(
            "absolute top-full left-0 right-0 bg-card/95 backdrop-blur-lg border-b border-border/50 shadow-2xl transition-all duration-500 ease-out",
            isOpen
              ? "opacity-100 visible translate-y-0 scale-100"
              : "opacity-0 invisible -translate-y-4 scale-95"
          )}
        >
          <div className="flex flex-col p-4 space-y-4 max-h-[40vh] overflow-y-auto text-center">
            {navigationItems.map((item, index) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "text-sm font-medium text-muted-foreground hover:text-primary transition-all duration-300 ease-out transform p-2 rounded-lg hover:bg-muted/50 hover:scale-105 active:scale-95 group",
                  isOpen
                    ? "translate-y-0 opacity-100 blur-0"
                    : "translate-y-6 opacity-0 blur-sm"
                )}
                style={{
                  transitionDelay: isOpen
                    ? `${100 + index * 75}ms`
                    : `${(navigationItems.length - index) * 25}ms`,
                  transitionDuration: "400ms",
                }}
                onClick={() => setIsOpen(false)}
              >
                <span className="relative overflow-hidden inline-block h-5">
                  <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full group-active:-translate-y-full">
                    {item.name}
                  </span>
                  <span className="absolute top-full left-0 inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full group-active:-translate-y-full">
                    {item.name}
                  </span>
                </span>
              </Link>
            ))}

            <div
              className={cn(
                "pt-4 border-t border-border/50 space-y-2 transition-all duration-400 ease-out",
                isOpen
                  ? "translate-y-0 opacity-100 blur-0"
                  : "translate-y-8 opacity-0 blur-sm"
              )}
              style={{
                transitionDelay: isOpen ? "400ms" : "0ms",
              }}
            >
              {!isLoaded ? (
                // Loading state for mobile
                <div className="space-y-2">
                  <div className="w-full h-10 bg-muted rounded animate-pulse" />
                  <div className="w-full h-10 bg-muted rounded-xl animate-pulse" />
                </div>
              ) : isSignedIn ? (
                // Authenticated user - show Dashboard
                <Link href="/dashboard">
                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl py-2 transition-all duration-200 hover:shadow-lg hover:shadow-primary/25 hover:-translate-y-0.5"
                    onClick={() => setIsOpen(false)}
                  >
                    Dashboard
                  </Button>
                </Link>
              ) : (
                // Unauthenticated user - show Sign In and Sign Up
                <>
                  <Link href="/signin">
                    <Button
                      variant="ghost"
                      className="w-full text-muted-foreground hover:text-primary justify-center transition-all duration-200 hover:translate-x-1"
                      onClick={() => setIsOpen(false)}
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl py-2 transition-all duration-200 hover:shadow-lg hover:shadow-primary/25 hover:-translate-y-0.5"
                      onClick={() => setIsOpen(false)}
                    >
                      Sign Up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden transition-all duration-300 ease-out"
          onClick={() => setIsOpen(false)}
          style={{
            animation: "fadeIn 300ms ease-out",
          }}
        />
      )}
    </>
  );
}
