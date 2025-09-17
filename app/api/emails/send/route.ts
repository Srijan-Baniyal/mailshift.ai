import { NextRequest, NextResponse } from 'next/server';
import { getOAuthToken } from '@/lib/auth';
import { GmailManager } from '@/lib/EmailUtilities/gmail-manager';
import { outgoingEmailSchema } from '@/lib/EmailUtilities/email-schemas';
import { z } from 'zod';

export async function POST(request: NextRequest) {
  try {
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
