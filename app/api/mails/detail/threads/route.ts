import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Not signed in" }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query') || 'in:inbox';
    const maxResults = parseInt(searchParams.get('maxResults') || '10');
    const threadIdFilter = searchParams.get('threadId');

    // Get the list of message IDs
    const listData = await gmailApi.getMessages(query, maxResults);
    
    if (!listData.messages || listData.messages.length === 0) {
      return NextResponse.json({ success: true, data: { threads: [] } });
    }
    
    // Group messages by threadId and get detailed information
    const threadMap = new Map<string, any[]>();
    
    // Process messages in smaller batches to avoid rate limits
    const batchSize = 5; // Process 5 messages at a time
    const messagesWithMetadata: any[] = [];
    
    for (let i = 0; i < listData.messages.length; i += batchSize) {
      const batch = listData.messages.slice(i, i + batchSize);
      
      const batchResults = await Promise.allSettled(
        batch.map(async (message: any) => {
          try {
            const messageData = await gmailApi.getMessageWithMetadata(message.id);
            const headers = messageData.payload?.headers || [];
            
            const subject = headers.find((h: any) => h.name === "Subject")?.value || "No Subject";
            const from = headers.find((h: any) => h.name === "From")?.value || "Unknown Sender";
            const date = headers.find((h: any) => h.name === "Date")?.value || "";
            const to = headers.find((h: any) => h.name === "To")?.value || "";
            
            return {
              id: message.id,
              threadId: message.threadId,
              subject,
              from,
              to,
              date,
              snippet: messageData.snippet || "",
              labelIds: messageData.labelIds || [],
              internalDate: messageData.internalDate
            };
          } catch (error) {
            console.error(`Error getting metadata for message ${message.id}:`, error);
            // Return a fallback object for failed messages
            return {
              id: message.id,
              threadId: message.threadId,
              subject: "Failed to load",
              from: "Unknown",
              to: "",
              date: "",
              snippet: "",
              labelIds: [],
              internalDate: "",
              error: true
            };
          }
        })
      );
      
      // Process results and add successful ones
      batchResults.forEach((result) => {
        if (result.status === 'fulfilled') {
          messagesWithMetadata.push(result.value);
        } else {
          console.error('Batch processing error:', result.reason);
        }
      });
      
      // Add a small delay between batches to respect rate limits
      if (i + batchSize < listData.messages.length) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
    
    // Group messages by threadId
    messagesWithMetadata.forEach(message => {
      // If threadIdFilter is specified, only include messages from that thread
      if (threadIdFilter && message.threadId !== threadIdFilter) {
        return;
      }
      
      if (!threadMap.has(message.threadId)) {
        threadMap.set(message.threadId, []);
      }
      threadMap.get(message.threadId)!.push(message);
    });
    
    // Convert map to array and process threads
    const threads = Array.from(threadMap.entries()).map(([threadId, messages]) => {
      // Sort messages by date (newest first)
      const sortedMessages = messages.sort((a, b) => {
        const dateA = new Date(a.date || a.internalDate || 0).getTime();
        const dateB = new Date(b.date || b.internalDate || 0).getTime();
        return dateB - dateA;
      });
      
      const latestMessage = sortedMessages[0];
      const messageCount = messages.length;
      
      // Determine if thread has unread messages
      const hasUnread = messages.some(msg => 
        msg.labelIds && msg.labelIds.includes('UNREAD')
      );
      
      // Get unique participants
      const participants = new Set<string>();
      messages.forEach(msg => {
        if (msg.from) participants.add(msg.from);
        if (msg.to) participants.add(msg.to);
      });
      
      // Clean subject (remove Re:, Fwd: prefixes for grouping)
      const cleanSubject = latestMessage.subject
        .replace(/^(Re:|RE:|Fwd:|FWD:|Fw:|FW:)\s*/gi, '')
        .trim();
      
      return {
        threadId,
        subject: latestMessage.subject,
        cleanSubject,
        snippet: latestMessage.snippet,
        messageCount,
        hasUnread,
        latestDate: latestMessage.date,
        latestInternalDate: latestMessage.internalDate,
        participants: Array.from(participants),
        latestFrom: latestMessage.from,
        messages: sortedMessages,
        // Summary for the thread
        summary: {
          totalMessages: messageCount,
          unreadCount: messages.filter(msg => 
            msg.labelIds && msg.labelIds.includes('UNREAD')
          ).length,
          participants: participants.size,
          dateRange: {
            latest: latestMessage.date,
            oldest: sortedMessages[sortedMessages.length - 1]?.date
          }
        }
      };
    });
    
    // Sort threads by latest message date (newest first)
    const sortedThreads = threads.sort((a, b) => {
      const dateA = new Date(a.latestDate || a.latestInternalDate || 0).getTime();
      const dateB = new Date(b.latestDate || b.latestInternalDate || 0).getTime();
      return dateB - dateA;
    });
    
    return NextResponse.json({ 
      success: true, 
      data: { 
        threads: sortedThreads,
        totalThreads: sortedThreads.length,
        threadsWithMultipleMessages: sortedThreads.filter(t => t.messageCount > 1).length,
        unreadThreads: sortedThreads.filter(t => t.hasUnread).length
      } 
    });
  } catch (error) {
    console.error("Error getting email threads:", error);
    // Check if it's a rate limit error
    const isRateLimit = error instanceof Error && error.message.includes('429');
    const statusCode = isRateLimit ? 429 : 500;
    const errorMessage = isRateLimit 
      ? "Rate limit exceeded. Please try again in a moment." 
      : error instanceof Error ? error.message : "Unknown error";
    
    return NextResponse.json(
      { 
        success: false, 
        data: { threads: [] },
        error: errorMessage,
        isRateLimit 
      },
      { status: statusCode }
    );
  }
}
