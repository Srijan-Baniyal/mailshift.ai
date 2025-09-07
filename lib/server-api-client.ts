import axios, { AxiosError } from 'axios';
import { getOAuthToken } from './auth';

// Rate limiting utility
class RateLimiter {
  private queue: Array<() => Promise<any>> = [];
  private processing = false;
  private lastRequestTime = 0;
  private minInterval = 100; // Minimum 100ms between requests

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    
    while (this.queue.length > 0) {
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequestTime;
      
      if (timeSinceLastRequest < this.minInterval) {
        await new Promise(resolve => setTimeout(resolve, this.minInterval - timeSinceLastRequest));
      }
      
      const fn = this.queue.shift()!;
      this.lastRequestTime = Date.now();
      await fn();
    }
    
    this.processing = false;
  }
}

const rateLimiter = new RateLimiter();

// Retry utility with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await rateLimiter.execute(fn);
    } catch (error) {
      lastError = error;
      
      if (attempt === maxRetries) break;
      
      // Check if it's a rate limit error (429) or server error (5xx)
      const axiosError = error as AxiosError;
      if (axiosError.response?.status === 429 || 
          (axiosError.response?.status && axiosError.response.status >= 500)) {
        
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
        console.log(`Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries + 1})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      // For other errors, don't retry
      break;
    }
  }
  
  throw lastError;
}

// Function to create authenticated Gmail API client (server-side only)
export async function createAuthenticatedGmailClient() {
  const accessToken = await getOAuthToken();
  
  return axios.create({
    baseURL: 'https://gmail.googleapis.com/gmail/v1',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
  });
}

// Gmail API helper functions (server-side only)
export const gmailApi = {
  async getMessages(query = 'in:inbox', maxResults = 10) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/messages?maxResults=${maxResults}&q=${query}`);
      return response.data;
    });
  },

  async getMessage(messageId: string, format = 'full') {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/messages/${messageId}?format=${format}`);
      return response.data;
    });
  },

  async getMessageWithMetadata(messageId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages/${messageId}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date&metadataHeaders=To`
      );
      return response.data;
    });
  },

  async getLabels() {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get('/users/me/labels');
      return response.data;
    });
  },

  async getProfile() {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get('/users/me/profile');
      return response.data;
    });
  },

  async getMessagesForLabel(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/messages?labelIds=${labelId}`);
      return response.data;
    });
  },

  async getThreadsForLabel(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/threads?labelIds=${labelId}`);
      return response.data;
    });
  },

  async getUnreadMessages(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/messages?labelIds=${labelId}&q=is:unread`);
      return response.data;
    });
  },

  async getUnreadThreads(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/threads?labelIds=${labelId}&q=is:unread`);
      return response.data;
    });
  },

  async getAttachment(messageId: string, attachmentId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/messages/${messageId}/attachments/${attachmentId}`);
      return response.data;
    });
  },
};
