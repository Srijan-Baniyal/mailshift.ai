"use client"

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Inbox,
  Mail,
  Trash2,
  AlertTriangle,
  Send,
  Edit3,
} from "lucide-react"

interface EmailCategoriesProps {
  onCategoryChange: (categoryId: string | null) => void
  stats?: {
    inbox?: { totalMessages: number; unreadMessages: number }
    spam?: { totalMessages: number }
    trash?: { totalMessages: number }
    drafts?: { totalMessages: number }
    sent?: { totalMessages: number }
  }
}

export default function EmailCategories({ onCategoryChange, stats }: EmailCategoriesProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    const category = searchParams.get("category");
    setSelectedCategory(category || null);
    onCategoryChange(category || null);
  }, [searchParams, onCategoryChange]);

  const categories = [
    {
      id: "inbox",
      name: "Inbox",
      icon: Inbox,
      count: stats?.inbox?.totalMessages || 0,
      color: "bg-primary text-primary-foreground",
    },
    {
      id: "unread",
      name: "Unread",
      icon: Mail,
      count: stats?.inbox?.unreadMessages || 0,
      color: "bg-accent text-accent-foreground",
    },
    {
      id: "sent",
      name: "Sent",
      icon: Send,
      count: stats?.sent?.totalMessages || 0,
      color: "bg-blue-500 text-white",
    },
    {
      id: "drafts",
      name: "Drafts",
      icon: Edit3,
      count: stats?.drafts?.totalMessages || 0,
      color: "bg-orange-500 text-white",
    },
    {
      id: "spam",
      name: "Spam",
      icon: AlertTriangle,
      count: stats?.spam?.totalMessages || 0,
      color: "bg-destructive text-destructive-foreground",
    },
    {
      id: "trash",
      name: "Trash",
      icon: Trash2,
      count: stats?.trash?.totalMessages || 0,
      color: "bg-muted text-muted-foreground",
    },
  ]

  const handleCategorySelect = (categoryId: string) => {
    const newSelectedCategory = selectedCategory === categoryId ? null : categoryId;
    setSelectedCategory(newSelectedCategory);
    const params = new URLSearchParams(searchParams.toString());
    if (newSelectedCategory) {
      params.set("category", newSelectedCategory);
    } else {
      params.delete("category");
    }
    router.push(`/dashboard?${params.toString()}`);
  }

  return (
    <div className="glass rounded-2xl p-4 sm:p-6 shadow-xl hover-lift">
      <h2 className="text-lg sm:text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
        <Mail className="w-5 h-5 text-primary" />
        Email Categories
      </h2>

      <div className="flex flex-wrap gap-2 sm:gap-3">
        {categories.map((category) => {
          const Icon = category.icon
          const isActive = selectedCategory === category.id

          return (
            <Button
              key={category.id}
              variant={isActive ? "default" : "outline"}
              size="sm"
              className={`group relative overflow-hidden transition-all duration-300 ease-out rounded-xl shadow ${
                isActive
                  ? "px-4 sm:px-6 py-2.5 sm:py-3 shadow-lg scale-105 bg-primary text-primary-foreground border-0"
                  : "px-3 sm:px-4 py-2 sm:py-2.5 hover:scale-102 glass-strong border-border/50 hover:border-primary/30"
              }
                hover:shadow-md active:scale-95
              `}
              onClick={() => handleCategorySelect(category.id)}
            >
              <div className={`flex items-center gap-2 relative z-10`}>
                <div
                  className={`p-1 rounded-md transition-all duration-300 ${
                    isActive ? "bg-primary-foreground/20" : "group-hover:bg-primary/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:scale-110" />
                </div>
                <span className="text-xs sm:text-sm font-medium">{category.name}</span>
                <Badge
                  variant={isActive ? "secondary" : "outline"}
                  className={`text-xs transition-all duration-300 ${
                    isActive ? "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30" : ""
                  }`}
                >
                  {category.count}
                </Badge>
              </div>

              {isActive && (
                <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/80 opacity-100 transition-opacity duration-300" />
              )}
            </Button>
          )
        })}
      </div>
    </div>
  )
}
