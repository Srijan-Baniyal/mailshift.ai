import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getOAuthToken } from '@/lib/auth';
import { GmailManager } from '@/lib/EmailUtilities/gmail-manager';
import { outgoingEmailSchema } from '@/lib/EmailUtilities/email-schemas';
import { z } from 'zod';
import { applyRateLimit, rateLimiters, getRateLimitIdentifier } from '@/lib/security/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // Get user ID for rate limiting
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    
    // Apply rate limiting to prevent email spam
    const identifier = getRateLimitIdentifier(request, userId);
    const rateLimitResult = await applyRateLimit(rateLimiters?.emailSend ?? null, identifier);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { 
          success: false,
          error: "Rate limit exceeded",
          message: "Too many emails sent. Please try again later.",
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
    
    const body = await request.json();
    
    // Validate request body
    const validatedData = outgoingEmailSchema.parse(body);
    
    // Get OAuth token
    const accessToken = await getOAuthToken();
    
    // Create Gmail manager instance
    const gmailManager = new GmailManager(accessToken);
    
    // Send email
    const result = await gmailManager.sendEmail(validatedData);
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || 'Failed to send email' 
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: {
        messageId: result.messageId,
        threadId: result.threadId,
      },
    });
  } catch (error) {
    console.error('Error in send email API:', error);
    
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
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
