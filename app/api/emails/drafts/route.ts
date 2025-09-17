import { NextRequest, NextResponse } from 'next/server';
import { getOAuthToken } from '@/lib/auth';
import { GmailManager } from '@/lib/EmailUtilities/gmail-manager';
import { createDraftSchema } from '@/lib/EmailUtilities/email-schemas';
import { z } from 'zod';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validatedData = createDraftSchema.parse(body);
    
    // Get OAuth token
    const accessToken = await getOAuthToken();
    
    // Create Gmail manager instance
    const gmailManager = new GmailManager(accessToken);
    
    // Create or update draft
    const result = await gmailManager.createDraft(validatedData);
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || 'Failed to create draft' 
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: {
        id: result.messageId,
        threadId: result.threadId,
      },
    });
  } catch (error) {
    console.error('Error in create draft API:', error);
    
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const draftId = searchParams.get('id');
    
    if (!draftId) {
      return NextResponse.json(
        { success: false, error: 'Draft ID is required' },
        { status: 400 }
      );
    }
    
    // Get OAuth token
    const accessToken = await getOAuthToken();
    
    // Create Gmail manager instance
    const gmailManager = new GmailManager(accessToken);
    
    // Get draft
    const draft = await gmailManager.getDraft(draftId);
    
    if (!draft) {
      return NextResponse.json(
        { success: false, error: 'Draft not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: draft,
    });
  } catch (error) {
    console.error('Error in get draft API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
