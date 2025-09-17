import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Not signed in" }, { status: 401 });
    }

    const { threadId } = await params;
    
    if (!threadId) {
      return NextResponse.json(
        { success: false, error: "Thread ID is required" },
        { status: 400 }
      );
    }

    console.log('Fetching thread messages for threadId:', threadId);

    // Get thread messages directly using Gmail API thread endpoint
    const threadData = await gmailApi.getThreadMessages(threadId);
    
    console.log('Thread response:', { 
      hasMessages: !!threadData.messages,
      messageCount: threadData.messages?.length || 0 
    });
    
    if (!threadData.messages || threadData.messages.length === 0) {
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
    
    // Process the messages to match our expected format
    const messagesWithDetails = threadData.messages.map((msg: any) => {
      const headers = msg.payload?.headers || [];
      
      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: headers.find((h: any) => h.name === "Subject")?.value || "",
        from: headers.find((h: any) => h.name === "From")?.value || "",
        to: headers.find((h: any) => h.name === "To")?.value || "",
        date: headers.find((h: any) => h.name === "Date")?.value || "",
        snippet: msg.snippet || "",
        labelIds: msg.labelIds || [],
        internalDate: msg.internalDate || "",
      };
    });
    
    // Sort messages by date (newest first for display)
    const sortedMessages = messagesWithDetails.sort((a: any, b: any) => {
      const dateA = new Date(a.date || a.internalDate || 0).getTime();
      const dateB = new Date(b.date || b.internalDate || 0).getTime();
      return dateB - dateA;
    });
    
    const latestMessage = sortedMessages[0];
    const messageCount = messagesWithDetails.length;
    
    // Determine if thread has unread messages
    const hasUnread = messagesWithDetails.some((msg: any) => 
      msg.labelIds && msg.labelIds.includes('UNREAD')
    );
    
    // Get unique participants
    const participants = new Set<string>();
    messagesWithDetails.forEach((msg: any) => {
      if (msg.from) participants.add(msg.from);
      if (msg.to) participants.add(msg.to);
    });
    
    // Create thread object that matches our expected format
    const thread = {
      threadId,
      subject: latestMessage.subject,
      snippet: latestMessage.snippet,
      messageCount,
      hasUnread,
      latestDate: latestMessage.date,
      latestFrom: latestMessage.from,
      latestTo: latestMessage.to,
      participants: Array.from(participants),
      messages: sortedMessages,
      summary: {
        totalMessages: messageCount,
        unreadCount: messagesWithDetails.filter((msg: any) => 
          msg.labelIds && msg.labelIds.includes('UNREAD')
        ).length,
        participants: participants.size,
        dateRange: {
          latest: latestMessage.date,
          oldest: sortedMessages[sortedMessages.length - 1]?.date
        }
      }
    };
    
    return NextResponse.json({ 
      success: true, 
      data: { 
        threads: [thread],
        totalThreads: 1,
        threadsWithMultipleMessages: messageCount > 1 ? 1 : 0,
        unreadThreads: hasUnread ? 1 : 0
      } 
    });
  } catch (error) {
    console.error("Error getting thread messages:", error);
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
