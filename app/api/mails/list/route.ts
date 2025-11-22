import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { EmailSyncEngine } from "@/lib/EmailUtilities/email-sync-engine";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from "@/lib/security/rate-limit";
import { EmailCache } from "@/lib/cache/redis-cache";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }
    
    // Apply rate limiting for read operations
    const identifier = getRateLimitIdentifier(request, userId);
    const rateLimitResult = await applyRateLimit(rateLimiters?.emailRead ?? null, identifier);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { 
          success: false,
          error: "Rate limit exceeded",
          message: "Too many requests. Please try again later.",
          retryAfter: Math.ceil((rateLimitResult.reset - Date.now()) / 1000)
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimitResult.reset).toISOString(),
          }
        }
      );
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query') || 'in:inbox';
    const maxResults = parseInt(searchParams.get('maxResults') || '10');
    const useStored = searchParams.get('useStored') !== 'false'; // Default to true
    const useCache = searchParams.get('useCache') !== 'false'; // Default to true

    // Try Redis cache first for instant response
    if (useCache) {
      try {
        const cachedData = await EmailCache.getEmailList(userId, query);
        if (cachedData) {
          return NextResponse.json({ 
            success: true, 
            data: { messages: cachedData },
            source: 'redis-cache'
          });
        }
      } catch (error) {
        console.error("Redis cache read error:", error);
        // Continue to next layer
      }
    }

    // Try to get from stored data (database)
    if (useStored) {
      try {
        const syncEngine = await EmailSyncEngine.createForCurrentUser();
        const storedThreads = await syncEngine.getStoredThreads(query, maxResults);
        
        if (storedThreads.length > 0) {
          // Transform stored threads to match expected format
          const messages = storedThreads.map(thread => ({
            id: thread.threadId, // Use threadId as message ID for compatibility
            threadId: thread.threadId,
            subject: thread.subject || "No Subject",
            from: thread.latestFrom || "Unknown Sender",
            date: thread.latestDate || "",
            snippet: thread.snippet || ""
          }));

          // Cache in Redis for next time
          if (useCache) {
            EmailCache.cacheEmailList(userId, query, messages).catch(err => 
              console.error('Failed to cache email list:', err)
            );
          }

          return NextResponse.json({ 
            success: true, 
            data: { messages },
            source: 'database'
          });
        }
      } catch (error) {
        console.error("Error fetching stored data:", error);
        // Fall through to Gmail API
      }
    }

    // Fallback to Gmail API if no stored data or error
    const listData = await gmailApi.getMessages(query, maxResults);
    
    if (!listData.messages || listData.messages.length === 0) {
      return NextResponse.json({ success: true, data: { messages: [] } });
    }
    
    // Get detailed information for each message
    const messagesWithMetadata = await Promise.all(
      listData.messages.map(async (message: any) => {
        try {
          const messageData = await gmailApi.getMessageWithMetadata(message.id);
          const headers = messageData.payload?.headers || [];
          
          const subject = headers.find((h: any) => h.name === "Subject")?.value || "No Subject";
          const from = headers.find((h: any) => h.name === "From")?.value || "Unknown Sender";
          const date = headers.find((h: any) => h.name === "Date")?.value || "";
          
          return {
            id: message.id,
            threadId: message.threadId,
            subject,
            from,
            date,
            snippet: messageData.snippet || ""
          };
        } catch (error) {
          console.error(`Error getting metadata for message ${message.id}:`, error);
          return {
            id: message.id,
            threadId: message.threadId,
            subject: "Failed to load",
            from: "Unknown",
            date: "",
            snippet: ""
          };
        }
      })
    );
    
    // Cache the fetched data in Redis
    if (useCache) {
      EmailCache.cacheEmailList(userId, query, messagesWithMetadata).catch(err => 
        console.error('Failed to cache email list from Gmail:', err)
      );
    }
    
    return NextResponse.json({ 
      success: true, 
      data: { messages: messagesWithMetadata },
      source: 'gmail-api' 
    });
  } catch (error) {
    console.error("Error getting messages with metadata:", error);
    return NextResponse.json(
      { 
        success: false, 
        data: { messages: [] },
        error: error instanceof Error ? error.message : "Unknown error" 
      },
      { status: 500 }
    );
  }
}
