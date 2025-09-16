"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Inbox,
  Mail,
  Trash2,
  AlertTriangle,
  Star,
  Paperclip,
  ChevronDown,
  Briefcase,
  Newspaper,
  User,
  DollarSign,
  Bell,
  ShoppingCart,
  Sparkles,
} from "lucide-react"

interface Email {
  id: string
  sender: string
  senderEmail: string
  subject: string
  preview: string
  timestamp: string
  isRead: boolean
  isStarred: boolean
  hasAttachment: boolean
  category: "inbox" | "unread" | "spam" | "trash"
  emailType?: "work" | "newsletters" | "personal" | "finance" | "subscriptions" | "shopping"
}

interface EmailCategoriesProps {
  onCategoryChange: (categoryId: string | null) => void
}

const emailData: Email[] = [
  {
    id: "1",
    sender: "Sarah Johnson",
    senderEmail: "sarah@company.com",
    subject: "Q4 Marketing Strategy Review",
    preview: "Hi team, I've prepared the quarterly marketing review document for your feedback...",
    timestamp: "2 hours ago",
    isRead: false,
    isStarred: true,
    hasAttachment: true,
    category: "inbox",
    emailType: "work",
  },
  {
    id: "2",
    sender: "Mike Chen",
    senderEmail: "mike@startup.io",
    subject: "Project Timeline Update",
    preview: "The development timeline has been updated based on our last meeting...",
    timestamp: "4 hours ago",
    isRead: false,
    isStarred: false,
    hasAttachment: false,
    category: "unread",
    emailType: "work",
  },
  {
    id: "5",
    sender: "Tech Newsletter",
    senderEmail: "news@techcrunch.com",
    subject: "Weekly Tech Roundup",
    preview: "This week's biggest tech stories and startup news...",
    timestamp: "1 day ago",
    isRead: false,
    isStarred: false,
    hasAttachment: false,
    category: "inbox",
    emailType: "newsletters",
  },
  {
    id: "6",
    sender: "Mom",
    senderEmail: "mom@family.com",
    subject: "Family Dinner This Sunday",
    preview: "Don't forget about our family dinner this Sunday at 6 PM...",
    timestamp: "3 hours ago",
    isRead: true,
    isStarred: true,
    hasAttachment: false,
    category: "inbox",
    emailType: "personal",
  },
  {
    id: "7",
    sender: "Chase Bank",
    senderEmail: "alerts@chase.com",
    subject: "Monthly Statement Available",
    preview: "Your monthly statement for account ending in 1234 is now available...",
    timestamp: "2 days ago",
    isRead: false,
    isStarred: false,
    hasAttachment: true,
    category: "unread",
    emailType: "finance",
  },
  {
    id: "8",
    sender: "Netflix",
    senderEmail: "info@netflix.com",
    subject: "New Shows Added This Week",
    preview: "Check out the latest additions to your Netflix library...",
    timestamp: "5 hours ago",
    isRead: false,
    isStarred: false,
    hasAttachment: false,
    category: "inbox",
    emailType: "subscriptions",
  },
  {
    id: "9",
    sender: "Amazon",
    senderEmail: "orders@amazon.com",
    subject: "Your Order Has Shipped",
    preview: "Great news! Your recent order is on its way...",
    timestamp: "1 day ago",
    isRead: true,
    isStarred: false,
    hasAttachment: false,
    category: "inbox",
    emailType: "shopping",
  },
  {
    id: "3",
    sender: "Spam Sender",
    senderEmail: "noreply@suspicious.com",
    subject: "You've won $1,000,000!",
    preview: "Congratulations! Click here to claim your prize...",
    timestamp: "1 day ago",
    isRead: false,
    isStarred: false,
    hasAttachment: false,
    category: "spam",
  },
  {
    id: "4",
    sender: "Old Newsletter",
    senderEmail: "newsletter@old.com",
    subject: "Weekly Updates",
    preview: "This week's updates and news...",
    timestamp: "1 week ago",
    isRead: true,
    isStarred: false,
    hasAttachment: false,
    category: "trash",
  },
]

const categories = [
  {
    id: "inbox",
    name: "Inbox",
    icon: Inbox,
    count: emailData.filter((e) => e.category === "inbox").length,
    color: "bg-primary text-primary-foreground",
  },
  {
    id: "unread",
    name: "Unread",
    icon: Mail,
    count: emailData.filter((e) => e.category === "unread").length,
    color: "bg-accent text-accent-foreground",
  },
  {
    id: "spam",
    name: "Spam",
    icon: AlertTriangle,
    count: emailData.filter((e) => e.category === "spam").length,
    color: "bg-destructive text-destructive-foreground",
  },
  {
    id: "trash",
    name: "Trash",
    icon: Trash2,
    count: emailData.filter((e) => e.category === "trash").length,
    color: "bg-muted text-muted-foreground",
  },
]

const emailTypes = [
  {
    id: "work",
    name: "Work",
    icon: Briefcase,
    color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  },
  {
    id: "newsletters",
    name: "Newsletters",
    icon: Newspaper,
    color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  },
  {
    id: "personal",
    name: "Personal",
    icon: User,
    color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  },
  {
    id: "finance",
    name: "Finance",
    icon: DollarSign,
    color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  },
  {
    id: "subscriptions",
    name: "Subscriptions",
    icon: Bell,
    color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  },
  {
    id: "shopping",
    name: "Shopping",
    icon: ShoppingCart,
    color: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
  },
]

export default function EmailCategories({ onCategoryChange }: EmailCategoriesProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedEmailType, setSelectedEmailType] = useState<string | null>(null)

  const getAvailableEmailTypes = (categoryId: string) => {
    const categoryEmails = emailData.filter((email) => email.category === categoryId)
    const availableTypes = [...new Set(categoryEmails.map((email) => email.emailType).filter(Boolean))]
    return emailTypes.filter((type) => availableTypes.includes(type.id as any))
  }

  const handleCategorySelect = (categoryId: string) => {
    const newSelectedCategory = selectedCategory === categoryId ? null : categoryId
    setSelectedCategory(newSelectedCategory)
    setSelectedEmailType(null)
    onCategoryChange(newSelectedCategory)
  }

  return (
    <div className="flex-1 flex flex-col space-y-6">
      <div className="glass rounded-2xl p-4 sm:p-6 shadow-xl hover-lift">
        <h2 className="text-lg sm:text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
          <Mail className="w-5 h-5 text-primary" />
          Email Categories
        </h2>

        <div className="flex flex-wrap gap-2 sm:gap-3 mb-4">
          {categories.map((category) => {
            const Icon = category.icon
            const isActive = selectedCategory === category.id
            const hasSubCategories = category.id === "inbox" || category.id === "unread"
            const showSubCategories = isActive && hasSubCategories

            return (
              <Button
                key={category.id}
                variant={isActive ? "default" : "outline"}
                size="sm"
                className={`group relative overflow-hidden transition-all duration-300 ease-out bg-foreground text-foreground border-foreground rounded-xl shadow ${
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
                  {hasSubCategories && (
                    <ChevronDown
                      className={`h-3 w-3 ml-1 transition-all duration-300 ease-out ${
                        showSubCategories ? "rotate-180 text-primary-foreground" : "rotate-0"
                      }`}
                    />
                  )}
                </div>

                {isActive && (
                  <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/80 opacity-100 transition-opacity duration-300" />
                )}
              </Button>
            )
          })}
        </div>

        {selectedCategory && (selectedCategory === "inbox" || selectedCategory === "unread") && (
          <div className="slide-in-bottom">
            <div className="glass-strong rounded-xl p-3 sm:p-4 border border-border/30">
              <div className="flex flex-wrap gap-2 mb-2">
                <span className="text-xs sm:text-sm text-muted-foreground mb-2 w-full flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  Email Types:
                </span>
                {getAvailableEmailTypes(selectedCategory).map((emailType, index) => {
                  const Icon = emailType.icon
                  const isActive = selectedEmailType === emailType.id
                  const typeCount = emailData.filter(
                    (email) => email.category === selectedCategory && email.emailType === emailType.id,
                  ).length

                  return (
                    <Button
                      key={emailType.id}
                      variant={isActive ? "default" : "outline"}
                      size="sm"
                      className={`
                        group transition-all duration-300 text-xs
                        ${
                          isActive
                            ? "scale-105 shadow-md bg-accent text-accent-foreground border-0"
                            : "hover:scale-102 glass border-border/40 hover:border-accent/40"
                        }
                        fade-in-scale
                      `}
                      style={{ animationDelay: `${index * 50}ms` }}
                      onClick={() => setSelectedEmailType(selectedEmailType === emailType.id ? null : emailType.id)}
                    >
                      <Icon className="h-3 w-3 mr-1.5 transition-transform duration-300 group-hover:scale-110" />
                      <span>{emailType.name}</span>
                      <Badge
                        variant="secondary"
                        className={`ml-1.5 text-xs transition-all duration-300 ${
                          isActive ? "bg-accent-foreground/20 text-accent-foreground" : ""
                        }`}
                      >
                        {typeCount}
                      </Badge>
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedCategory ? (
        <div className="flex-1 flex flex-col">
          {(() => {
            let categoryEmails = emailData.filter((email) => email.category === selectedCategory)
            if (selectedEmailType) {
              categoryEmails = categoryEmails.filter((email) => email.emailType === selectedEmailType)
            }
            const category = categories.find((c) => c.id === selectedCategory)
            const emailType = emailTypes.find((t) => t.id === selectedEmailType)

            return (
              <div className="flex-1 space-y-4 fade-in-scale">
                <div className="glass rounded-xl p-4 border border-border/30 hover-lift">
                  <div className="flex items-center gap-3">
                    {category && (
                      <div className="p-2 rounded-lg bg-primary/10">
                        <category.icon className="h-5 w-5 text-primary" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h2 className="text-lg sm:text-xl font-semibold text-foreground">{category?.name}</h2>
                      {emailType && (
                        <div className="flex items-center gap-2 mt-1">
                          <emailType.icon className="h-4 w-4 text-accent" />
                          <span className="text-sm font-medium text-accent">{emailType.name}</span>
                        </div>
                      )}
                    </div>
                    <Badge variant="secondary" className="glass border border-border/30">
                      {categoryEmails.length} emails
                    </Badge>
                  </div>
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-2">
                  {categoryEmails.map((email, index) => (
                    <Card
                      key={email.id}
                      className={`
                        group cursor-pointer transition-all duration-300 hover-lift glass border-border/30
                        ${
                          !email.isRead
                            ? "border-l-4 border-l-primary shadow-md"
                            : "border-l-4 border-l-transparent hover:border-l-accent/50"
                        }
                        hover:shadow-lg hover:scale-[1.01] active:scale-[0.99]
                        fade-in-scale
                      `}
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-start space-x-3">
                          <Avatar className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0 ring-2 ring-border/30 group-hover:ring-primary/30 transition-all duration-300">
                            <AvatarImage src="/placeholder.svg" />
                            <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-xs sm:text-sm font-semibold">
                              {email.sender
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span
                                className={`font-medium text-sm sm:text-base truncate transition-colors duration-300 ${
                                  !email.isRead
                                    ? "text-foreground"
                                    : "text-muted-foreground group-hover:text-foreground"
                                }`}
                              >
                                {email.sender}
                              </span>
                              <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0 ml-2">
                                {email.hasAttachment && (
                                  <div className="p-1 rounded bg-accent/10">
                                    <Paperclip className="h-3 w-3 sm:h-4 sm:w-4 text-accent" />
                                  </div>
                                )}
                                {email.isStarred && (
                                  <Star className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500 fill-current animate-pulse" />
                                )}
                                <span className="text-xs text-muted-foreground hidden sm:inline glass px-2 py-1 rounded-full border border-border/30">
                                  {email.timestamp}
                                </span>
                              </div>
                            </div>

                            <h3
                              className={`text-xs sm:text-sm mb-2 truncate transition-colors duration-300 ${
                                !email.isRead
                                  ? "font-semibold text-foreground"
                                  : "font-medium text-muted-foreground group-hover:text-foreground/80"
                              }`}
                            >
                              {email.subject}
                            </h3>

                            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 group-hover:text-foreground/80 transition-colors duration-300">
                              {email.preview}
                            </p>
                            <span className="text-xs text-muted-foreground sm:hidden mt-2 block glass px-2 py-1 rounded-full border border-border/30 w-fit">
                              {email.timestamp}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )
          })()}
        </div>
      ) : (
        <div className="flex-1 glass rounded-2xl p-6 sm:p-8 flex items-center justify-center border border-border/30 hover-lift">
          <div className="text-center fade-in-scale">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 rounded-full blur-xl"></div>
              <Mail className="relative h-16 w-16 sm:h-20 sm:w-20 text-primary mx-auto" />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3">Select a category to view emails</h3>
            <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto text-pretty">
              Choose from Inbox, Unread, Spam, or Trash to manage your emails efficiently
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
