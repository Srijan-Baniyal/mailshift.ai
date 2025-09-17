import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const maxResults = parseInt(searchParams.get('maxResults') || '30');

    console.log('Fetching sent threads with maxResults:', maxResults);

    // Get sent threads with proper processing
    const listData = await gmailApi.getSentThreads(maxResults);
    
    console.log('Sent threads response:', { 
      threadsCount: listData.threads?.length || 0, 
      hasThreads: !!listData.threads 
    });
    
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
          // Get thread details directly from Gmail API
          const { createAuthenticatedGmailClient } = await import("@/lib/EmailUtilities/server-api-client");
          const client = await createAuthenticatedGmailClient();
          const threadResponse = await client.get(`/users/me/threads/${thread.id}?format=full`);
          const threadData = threadResponse.data;
          
          if (!threadData.messages || threadData.messages.length === 0) {
            return null;
          }
          
          // Get the latest message in the thread (first message in the array)
          const latestMessage = threadData.messages[0];
          const latestHeaders = latestMessage.payload?.headers || [];
          
          return {
            threadId: thread.id,
            subject: latestHeaders.find((h: any) => h.name === "Subject")?.value || "No Subject",
            snippet: latestMessage.snippet || "",
            messageCount: threadData.messages.length,
            hasUnread: false, // Sent emails are typically marked as read
            latestDate: latestHeaders.find((h: any) => h.name === "Date")?.value || "",
            latestFrom: latestHeaders.find((h: any) => h.name === "From")?.value || "Me",
            latestTo: latestHeaders.find((h: any) => h.name === "To")?.value || "Unknown",
            participants: [latestHeaders.find((h: any) => h.name === "To")?.value || "Unknown"],
            messages: threadData.messages.map((msg: any) => ({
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
              totalMessages: threadData.messages.length,
              unreadCount: 0, // Sent emails are typically not unread
              participants: 1,
              dateRange: {
                latest: latestHeaders.find((h: any) => h.name === "Date")?.value || "",
                oldest: latestHeaders.find((h: any) => h.name === "Date")?.value || "",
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
    
    console.log('Processed sent threads:', {
      totalProcessed: validThreads.length,
      sample: validThreads.slice(0, 2).map(t => ({ 
        subject: t?.subject, 
        messageCount: t?.messageCount 
      }))
    });
    
    return NextResponse.json({ 
      success: true, 
      data: { 
        threads: validThreads,
        totalThreads: validThreads.length,
        threadsWithMultipleMessages: validThreads.filter(t => t!.messageCount > 1).length,
        unreadThreads: 0 // Sent emails are typically not unread
      } 
    });
  } catch (error) {
    console.error("Error getting sent emails:", error);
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
