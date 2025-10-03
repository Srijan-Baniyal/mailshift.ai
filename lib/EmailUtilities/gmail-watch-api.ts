import { google } from 'googleapis';
import { getOAuthToken } from '@/lib/auth';

export interface WatchConfig {
  topicName: string;
  labelIds?: string[];
  labelFilterAction?: 'include' | 'exclude';
}

export interface WatchResponse {
  historyId: string;
  expiration: string;
}

export class GmailWatchAPI {
  private gmailClient: any;

  constructor() {
    this.initializeClient();
  }

  private async initializeClient() {
    const accessToken = await getOAuthToken();
    
    const auth = new google.auth.OAuth2();
    auth.setCredentials({
      access_token: accessToken,
    });
    
    this.gmailClient = google.gmail({ version: 'v1', auth });
  }

  /**
   * Set up Gmail Watch for real-time notifications
   */
  async setupWatch(config: WatchConfig): Promise<WatchResponse> {
    try {
      const response = await this.gmailClient.users.watch({
        userId: 'me',
        requestBody: {
          topicName: config.topicName,
          labelIds: config.labelIds || ['INBOX', 'SENT', 'UNREAD'],
          labelFilterAction: config.labelFilterAction || 'include'
        }
      });

      return {
        historyId: response.data.historyId,
        expiration: response.data.expiration
      };
    } catch (error) {
      console.error('Error setting up Gmail watch:', error);
      throw new Error(`Failed to setup Gmail watch: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Stop Gmail Watch
   */
  async stopWatch(): Promise<void> {
    try {
      await this.gmailClient.users.stop({
        userId: 'me'
      });
    } catch (error) {
      console.error('Error stopping Gmail watch:', error);
      throw new Error(`Failed to stop Gmail watch: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get current watch status
   */
  async getWatchStatus(): Promise<any> {
    try {
      const response = await this.gmailClient.users.getProfile({
        userId: 'me'
      });

      return {
        historyId: response.data.historyId,
        emailAddress: response.data.emailAddress,
        messagesTotal: response.data.messagesTotal,
        threadsTotal: response.data.threadsTotal
      };
    } catch (error) {
      console.error('Error getting watch status:', error);
      throw new Error(`Failed to get watch status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get history using History API for incremental sync
   */
  async getHistory(startHistoryId: string): Promise<any> {
    try {
      const response = await this.gmailClient.users.history.list({
        userId: 'me',
        startHistoryId: startHistoryId,
        historyTypes: ['messageAdded', 'messageDeleted', 'labelAdded', 'labelRemoved']
      });

      return {
        history: response.data.history,
        historyId: response.data.historyId
      };
    } catch (error) {
      console.error('Error getting history:', error);
      throw new Error(`Failed to get history: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

// Singleton instance
export const gmailWatchAPI = new GmailWatchAPI();
