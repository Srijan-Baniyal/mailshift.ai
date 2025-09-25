"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Inbox,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  Send,
  Edit,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { useState } from "react";

interface EmptyStateProps {
  variant: "empty" | "error" | "loading";
  title: string;
  description: string;
  onAction?: () => void;
  actionText?: string;
  category?: string;
}

export default function EmptyState({
  variant,
  title,
  description,
  onAction,
  actionText = "Retry",
  category,
}: EmptyStateProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async () => {
    if (onAction) {
      setIsLoading(true);
      try {
        await onAction();
      } finally {
        setIsLoading(false);
      }
    }
  };

  const getIcon = () => {
    switch (category) {
      case "inbox":
        return <Inbox className="h-12 w-12 text-muted-foreground" />;
      case "unread":
        return <MessageSquare className="h-12 w-12 text-muted-foreground" />;
      case "sent":
        return <Send className="h-12 w-12 text-muted-foreground" />;
      case "drafts":
        return <Edit className="h-12 w-12 text-muted-foreground" />;
      case "spam":
        return <AlertTriangle className="h-12 w-12 text-destructive" />;
      case "trash":
        return <Trash2 className="h-12 w-12 text-destructive" />;
      default:
        return <Inbox className="h-12 w-12 text-muted-foreground" />;
    }
  };

  const getVariantIcon = () => {
    if (variant === "error") return <AlertCircle className="h-12 w-12 text-destructive" />;
    if (variant === "loading") return <RefreshCw className="h-12 w-12 text-primary animate-spin" />;
    return getIcon();
  };

  return (
    <Card className="max-w-md mx-auto border-0 shadow-lg bg-card/50 backdrop-blur-sm">
      <CardHeader className="text-center space-y-4">
        <div className="flex items-center justify-center w-16 h-16 mx-auto rounded-full bg-muted">
          {getVariantIcon()}
        </div>
        <CardTitle className="text-xl font-bold text-foreground">{title}</CardTitle>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </CardHeader>
      <CardContent className="pt-0">
        {onAction && (
          <Button
            onClick={handleAction}
            disabled={isLoading}
            className="w-full shadow-lg hover:shadow-xl transition-all duration-300"
          >
            {isLoading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Loading...
              </>
            ) : (
              actionText
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}