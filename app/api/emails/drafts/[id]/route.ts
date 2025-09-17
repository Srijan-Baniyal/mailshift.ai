import { NextRequest, NextResponse } from 'next/server';
import { getOAuthToken } from '@/lib/auth';
import { GmailManager } from '@/lib/EmailUtilities/gmail-manager';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const resolvedParams = await params;
    const draftId = resolvedParams.id;
    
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
    
    // Delete draft
    const success = await gmailManager.deleteDraft(draftId);
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete draft' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Draft deleted successfully',
    });
  } catch (error) {
    console.error('Error in delete draft API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const resolvedParams = await params;
    const draftId = resolvedParams.id;
    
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
    
    // Send draft
    const result = await gmailManager.sendDraft(draftId);
    
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || 'Failed to send draft' 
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
    console.error('Error in send draft API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
