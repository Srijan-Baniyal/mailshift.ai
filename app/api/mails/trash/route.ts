import { NextRequest, NextResponse } from "next/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";
import { z } from "zod";

const trashSchema = z.object({
  messageIds: z.array(z.string()).optional(),
  threadId: z.string().optional(),
  action: z.enum(['move_to_trash', 'restore_from_trash', 'permanent_delete']),
}).refine(
  (data) => data.messageIds || data.threadId,
  {
    message: "Either messageIds or threadId must be provided",
  }
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = trashSchema.parse(body);
    
    let result;
    
    if (validatedData.action === 'move_to_trash') {
      if (validatedData.threadId) {
        result = await gmailApi.moveThreadToTrash(validatedData.threadId);
      } else if (validatedData.messageIds) {
        result = await gmailApi.moveToTrash(validatedData.messageIds);
      }
    } else if (validatedData.action === 'restore_from_trash') {
      if (validatedData.threadId) {
        result = await gmailApi.restoreThreadFromTrash(validatedData.threadId);
      } else if (validatedData.messageIds) {
        result = await gmailApi.restoreFromTrash(validatedData.messageIds);
      }
    } else if (validatedData.action === 'permanent_delete') {
      if (validatedData.threadId) {
        result = await gmailApi.permanentDeleteThread(validatedData.threadId);
      } else if (validatedData.messageIds) {
        result = await Promise.all(
          validatedData.messageIds.map(messageId => 
            gmailApi.permanentDeleteMessage(messageId)
          )
        );
      }
    }
    
    return NextResponse.json({ 
      success: true, 
      data: result,
      message: `Successfully ${validatedData.action.replace('_', ' ')}` 
    });
  } catch (error) {
    console.error("Error with trash operation:", error);
    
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
    const maxResults = parseInt(searchParams.get('maxResults') || '30');

    console.log("Getting trash threads with maxResults:", maxResults);
    
    // Get trash threads with proper processing
    const listData = await gmailApi.getTrashThreads(maxResults);
    
    console.log("Raw trash threads response:", {
      hasThreads: !!listData.threads,
      threadCount: listData.threads?.length || 0,
      resultSizeEstimate: listData.resultSizeEstimate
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
    
    // Get detailed information for each thread using proper thread processing
    const threadsWithDetails = await Promise.all(
      listData.threads.map(async (thread: any) => {
        try {
          // Get full thread data from Gmail API
          const threadData = await gmailApi.getMessage(thread.id, 'full');
          
          if (!threadData || !threadData.messages) {
            // If direct thread fetch fails, try getting the thread via threads endpoint
            const fullThreadData = await gmailApi.getThreadMessages(thread.id);
            if (!fullThreadData?.messages || fullThreadData.messages.length === 0) {
              return null;
            }
            
            // Process the full thread data
            const messages = fullThreadData.messages;
            const latestMessage = messages[messages.length - 1];
            const headers = latestMessage.payload?.headers || [];
            
            const subject = headers.find((h: any) => h.name === "Subject")?.value || "No Subject";
            const cleanSubject = subject
              .replace(/^(Re:|RE:|Fwd:|FWD:|Fw:|FW:)\s*/gi, '')
              .trim();
            
            return {
              threadId: thread.id,
              subject,
              cleanSubject,
              snippet: latestMessage.snippet || "",
              messageCount: messages.length,
              hasUnread: messages.some((msg: any) => msg.labelIds?.includes('UNREAD')),
              latestDate: headers.find((h: any) => h.name === "Date")?.value || "",
              latestInternalDate: latestMessage.internalDate || "",
              latestFrom: headers.find((h: any) => h.name === "From")?.value || "Unknown",
              participants: [...new Set(messages.map((msg: any) => 
                msg.payload?.headers?.find((h: any) => h.name === "From")?.value || "Unknown"
              ))],
              messages: messages.map((msg: any) => ({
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
                totalMessages: messages.length,
                unreadCount: messages.filter((msg: any) => msg.labelIds?.includes('UNREAD')).length,
                participants: [...new Set(messages.map((msg: any) => 
                  msg.payload?.headers?.find((h: any) => h.name === "From")?.value || "Unknown"
                ))].length,
                dateRange: {
                  latest: headers.find((h: any) => h.name === "Date")?.value || "",
                  oldest: messages[0]?.payload?.headers?.find((h: any) => h.name === "Date")?.value || "",
                }
              }
            };
          }
          
          // Handle single message response (fallback)
          const headers = threadData.payload?.headers || [];
          const subject = headers.find((h: any) => h.name === "Subject")?.value || "No Subject";
          const cleanSubject = subject
            .replace(/^(Re:|RE:|Fwd:|FWD:|Fw:|FW:)\s*/gi, '')
            .trim();
          
          return {
            threadId: thread.id,
            subject,
            cleanSubject,
            snippet: threadData.snippet || "",
            messageCount: 1,
            hasUnread: threadData.labelIds?.includes('UNREAD') || false,
            latestDate: headers.find((h: any) => h.name === "Date")?.value || "",
            latestInternalDate: threadData.internalDate || "",
            latestFrom: headers.find((h: any) => h.name === "From")?.value || "Unknown",
            participants: [headers.find((h: any) => h.name === "From")?.value || "Unknown"],
            messages: [{
              id: threadData.id,
              threadId: threadData.threadId,
              subject: headers.find((h: any) => h.name === "Subject")?.value || "",
              from: headers.find((h: any) => h.name === "From")?.value || "",
              to: headers.find((h: any) => h.name === "To")?.value || "",
              date: headers.find((h: any) => h.name === "Date")?.value || "",
              snippet: threadData.snippet || "",
              labelIds: threadData.labelIds || [],
              internalDate: threadData.internalDate || "",
            }],
            summary: {
              totalMessages: 1,
              unreadCount: threadData.labelIds?.includes('UNREAD') ? 1 : 0,
              participants: 1,
              dateRange: {
                latest: headers.find((h: any) => h.name === "Date")?.value || "",
                oldest: headers.find((h: any) => h.name === "Date")?.value || "",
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
    console.error("Error getting trash emails:", error);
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
