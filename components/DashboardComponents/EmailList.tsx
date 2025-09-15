import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bot, Star, Paperclip } from "lucide-react"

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
  avatar?: string
}
interface EmailListProps {
  mode: "normal" | "ai"
}

export default function EmailList({ mode }: EmailListProps) {
  const emails = mode === "normal" ? normalEmails : aiEmails

  return (
    <div className="space-y-3">
      {mode === "ai" && (
        <div className="flex items-center space-x-2 mb-4 p-3 bg-accent/10 rounded-lg border border-accent/20">
          <Bot className="h-5 w-5 text-accent" />
          <span className="text-sm font-medium text-accent">
            AI Mode Active - Smart email management and insights enabled
          </span>
        </div>
      )}

      {emails.map((email) => (
        <Card
          key={email.id}
          className={`cursor-pointer transition-all hover:shadow-md ${
            !email.isRead ? "bg-card border-l-4 border-l-accent" : "bg-card/50"
          }`}
        >
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={email.avatar || "/placeholder.svg"} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {email.sender
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center space-x-2">
                    <span className={`font-medium ${!email.isRead ? "text-foreground" : "text-muted-foreground"}`}>
                      {email.sender}
                    </span>
                    {mode === "ai" && (
                      <Badge variant="secondary" className="text-xs">
                        <Bot className="h-3 w-3 mr-1" />
                        AI
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    {email.hasAttachment && <Paperclip className="h-4 w-4 text-muted-foreground" />}
                    {email.isStarred && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                    <span className="text-xs text-muted-foreground">{email.timestamp}</span>
                  </div>
                </div>

                <h3
                  className={`text-sm mb-1 ${!email.isRead ? "font-semibold text-foreground" : "font-medium text-muted-foreground"}`}
                >
                  {email.subject}
                </h3>

                <p className="text-sm text-muted-foreground line-clamp-2">{email.preview}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
