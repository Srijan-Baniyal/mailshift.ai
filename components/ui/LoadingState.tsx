"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  variant?: "default" | "skeleton" | "shimmer" | "spinner";
  className?: string;
  text?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Reusable Loading State Component
 * Supports multiple variants: default spinner, skeleton, shimmer
 */
export default function LoadingState({
  variant = "default",
  className,
  text,
  size = "md",
}: LoadingStateProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  if (variant === "spinner") {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-3", className)}>
        <Loader2 className={cn("animate-spin text-primary", sizeClasses[size])} />
        {text && <p className="text-sm text-muted-foreground animate-pulse">{text}</p>}
      </div>
    );
  }

  if (variant === "skeleton") {
    return (
      <div className={cn("space-y-3", className)}>
        <div className="h-4 bg-muted rounded skeleton-pulse w-3/4" />
        <div className="h-4 bg-muted rounded skeleton-pulse w-full" />
        <div className="h-4 bg-muted rounded skeleton-pulse w-5/6" />
      </div>
    );
  }

  if (variant === "shimmer") {
    return (
      <div className={cn("space-y-3", className)}>
        <div className="h-20 bg-muted rounded-lg shimmer" />
        <div className="h-20 bg-muted rounded-lg shimmer" />
        <div className="h-20 bg-muted rounded-lg shimmer" />
      </div>
    );
  }

  // Default variant
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 p-8", className)}>
      <div className="relative">
        <div className="h-12 w-12 rounded-full border-4 border-muted" />
        <div className="absolute top-0 left-0 h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
      {text && (
        <div className="text-center space-y-1">
          <p className="text-sm font-medium text-foreground">{text}</p>
          <div className="flex gap-1 justify-center">
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton Card - for card loading states
 */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-lg border border-border p-6 space-y-4", className)}>
      <div className="flex items-center gap-4">
        <div className="h-12 w-12 rounded-full bg-muted skeleton-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-muted rounded skeleton-pulse w-1/2" />
          <div className="h-3 bg-muted rounded skeleton-pulse w-3/4" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-muted rounded skeleton-pulse" />
        <div className="h-3 bg-muted rounded skeleton-pulse w-5/6" />
      </div>
    </div>
  );
}

/**
 * Skeleton List - for list loading states
 */
export function SkeletonList({ count = 5, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-4 rounded-lg border border-border">
          <div className="h-10 w-10 rounded-md bg-muted skeleton-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-muted rounded skeleton-pulse w-3/4" />
            <div className="h-3 bg-muted rounded skeleton-pulse w-1/2" />
          </div>
          <div className="h-8 w-20 bg-muted rounded skeleton-pulse" />
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton Table - for table loading states
 */
export function SkeletonTable({ 
  rows = 5, 
  columns = 4,
  className 
}: { 
  rows?: number; 
  columns?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      {/* Header */}
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }).map((_, i) => (
          <div key={`header-${i}`} className="h-4 bg-muted rounded skeleton-pulse" />
        ))}
      </div>
      
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div 
          key={`row-${rowIndex}`}
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
        >
          {Array.from({ length: columns }).map((_, colIndex) => (
            <div key={`cell-${rowIndex}-${colIndex}`} className="h-8 bg-muted rounded skeleton-pulse" />
          ))}
        </div>
      ))}
    </div>
  );
}
