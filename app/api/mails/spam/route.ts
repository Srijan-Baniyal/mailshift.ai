import { NextRequest, NextResponse } from "next/server";
import { gmailApi } from "@/lib/server-api-client";
import { z } from "zod";

const spamSchema = z.object({
  messageIds: z.array(z.string()).optional(),
  threadId: z.string().optional(),
  action: z.enum(['mark_as_spam', 'unmark_as_spam']),
}).refine(
  (data) => data.messageIds || data.threadId,
  {
    message: "Either messageIds or threadId must be provided",
  }
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = spamSchema.parse(body);
    
    let result;
    
    if (validatedData.action === 'mark_as_spam') {
      if (validatedData.threadId) {
        result = await gmailApi.markThreadAsSpam(validatedData.threadId);
      } else if (validatedData.messageIds) {
        result = await gmailApi.markAsSpam(validatedData.messageIds);
      }
    } else if (validatedData.action === 'unmark_as_spam') {
      if (validatedData.threadId) {
        result = await gmailApi.unmarkThreadAsSpam(validatedData.threadId);
      } else if (validatedData.messageIds) {
        result = await gmailApi.unmarkAsSpam(validatedData.messageIds);
      }
    }
    
    return NextResponse.json({ 
      success: true, 
      data: result,
      message: `Successfully ${validatedData.action.replace('_', ' ')}` 
    });
  } catch (error) {
    console.error("Error with spam operation:", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid request data',
          details: error.issues 
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const maxResults = parseInt(searchParams.get('maxResults') || '20');

    // Get spam threads with proper processing
    const listData = await gmailApi.getSpamThreads(maxResults);
    
    if (!listData.threads || listData.threads.length === 0) {
      return NextResponse.json({ 
        success: true, 
        data: { 
          threads: [], 
          totalThreads: 0, 
          threadsWithMultipleMessages: 0, 
          unreadThreads: 0 
        } 
      });
    }
    
    // Get detailed information for each thread
    const threadsWithDetails = await Promise.all(
      listData.threads.map(async (thread: any) => {
        try {
          // For threads, get the first message from the thread
          const messages = await gmailApi.getMessages(`in:spam thread:${thread.id}`, 1);
          if (!messages.messages || messages.messages.length === 0) {
            return null;
          }
          const threadData = await gmailApi.getMessage(messages.messages[0].id, 'full');
          const messageData = threadData.payload ? [threadData] : [];
          
          return {
            threadId: thread.id,
            subject: threadData.payload?.headers?.find((h: any) => h.name === "Subject")?.value || "No Subject",
            snippet: threadData.snippet || "",
            messageCount: 1,
            hasUnread: threadData.labelIds?.includes('UNREAD') || false,
            latestDate: threadData.payload?.headers?.find((h: any) => h.name === "Date")?.value || "",
            latestFrom: threadData.payload?.headers?.find((h: any) => h.name === "From")?.value || "Unknown",
            participants: [threadData.payload?.headers?.find((h: any) => h.name === "From")?.value || "Unknown"],
            messages: messageData.map((msg: any) => ({
              id: msg.id,
              threadId: msg.threadId,
              subject: msg.payload?.headers?.find((h: any) => h.name === "Subject")?.value || "",
              from: msg.payload?.headers?.find((h: any) => h.name === "From")?.value || "",
              to: msg.payload?.headers?.find((h: any) => h.name === "To")?.value || "",
              date: msg.payload?.headers?.find((h: any) => h.name === "Date")?.value || "",
              snippet: msg.snippet || "",
              labelIds: msg.labelIds || [],
              internalDate: msg.internalDate || "",
            })),
            summary: {
              totalMessages: 1,
              unreadCount: threadData.labelIds?.includes('UNREAD') ? 1 : 0,
              participants: 1,
              dateRange: {
                latest: threadData.payload?.headers?.find((h: any) => h.name === "Date")?.value || "",
                oldest: threadData.payload?.headers?.find((h: any) => h.name === "Date")?.value || "",
              }
            }
          };
        } catch (error) {
          console.error(`Error getting thread details for ${thread.id}:`, error);
          return null;
        }
      })
    );
    
    const validThreads = threadsWithDetails.filter(thread => thread !== null);
    
    return NextResponse.json({ 
      success: true, 
      data: { 
        threads: validThreads,
        totalThreads: validThreads.length,
        threadsWithMultipleMessages: validThreads.filter(t => t!.messageCount > 1).length,
        unreadThreads: validThreads.filter(t => t!.hasUnread).length
      } 
    });
  } catch (error) {
    console.error("Error getting spam emails:", error);
    return NextResponse.json(
      { 
        success: false, 
        data: { 
          threads: [], 
          totalThreads: 0, 
          threadsWithMultipleMessages: 0, 
          unreadThreads: 0 
        },
        error: error instanceof Error ? error.message : "Unknown error" 
      },
      { status: 500 }
    );
  }
}
