import axios, { AxiosError } from "axios";
import { getOAuthToken } from "@/lib/auth";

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
        await new Promise((resolve) =>
          setTimeout(resolve, this.minInterval - timeSinceLastRequest)
        );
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
      if (
        axiosError.response?.status === 429 ||
        (axiosError.response?.status && axiosError.response.status >= 500)
      ) {
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
        console.log(
          `Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${
            maxRetries + 1
          })`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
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
    baseURL: "https://gmail.googleapis.com/gmail/v1",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

// Gmail API helper functions (server-side only)
export const gmailApi = {
  async getMessages(query = "in:inbox", maxResults = 10) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages?maxResults=${maxResults}&q=${query}`
      );
      return response.data;
    });
  },

  async getMessage(messageId: string, format = "full") {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages/${messageId}?format=${format}`
      );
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
      const response = await client.get("/users/me/labels");
      return response.data;
    });
  },

  async getProfile() {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get("/users/me/profile");
      return response.data;
    });
  },

  async getMessagesForLabel(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages?labelIds=${labelId}`
      );
      return response.data;
    });
  },

  async getThreadsForLabel(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/threads?labelIds=${labelId}`
      );
      return response.data;
    });
  },

  async getUnreadMessages(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages?labelIds=${labelId}&q=is:unread`
      );
      return response.data;
    });
  },

  async getUnreadThreads(labelId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/threads?labelIds=${labelId}&q=is:unread`
      );
      return response.data;
    });
  },

  async getAttachment(messageId: string, attachmentId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages/${messageId}/attachments/${attachmentId}`
      );
      return response.data;
    });
  },

  async getThreadMessages(threadId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(`/users/me/threads/${threadId}`);
      return response.data;
    });
  },

  async modifyMessageLabels(
    messageId: string,
    addLabelIds: string[] = [],
    removeLabelIds: string[] = []
  ) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.post(
        `/users/me/messages/${messageId}/modify`,
        {
          addLabelIds,
          removeLabelIds,
        }
      );
      return response.data;
    });
  },

  async modifyThreadLabels(
    threadId: string,
    addLabelIds: string[] = [],
    removeLabelIds: string[] = []
  ) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.post(
        `/users/me/threads/${threadId}/modify`,
        {
          addLabelIds,
          removeLabelIds,
        }
      );
      return response.data;
    });
  },

  async markAsRead(messageIds: string[]) {
    const results = await Promise.all(
      messageIds.map((messageId) =>
        this.modifyMessageLabels(messageId, [], ["UNREAD"])
      )
    );
    return results;
  },

  async markAsUnread(messageIds: string[]) {
    const results = await Promise.all(
      messageIds.map((messageId) =>
        this.modifyMessageLabels(messageId, ["UNREAD"], [])
      )
    );
    return results;
  },

  async markThreadAsRead(threadId: string) {
    return this.modifyThreadLabels(threadId, [], ["UNREAD"]);
  },

  async markThreadAsUnread(threadId: string) {
    return this.modifyThreadLabels(threadId, ["UNREAD"], []);
  },

  // Trash operations using Gmail API endpoints
  async moveToTrash(messageIds: string[]) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const results = await Promise.all(
        messageIds.map(async (messageId) => {
          const response = await client.post(
            `/users/me/messages/${messageId}/trash`
          );
          return response.data;
        })
      );
      return results;
    });
  },

  async moveThreadToTrash(threadId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      // Get all message IDs in the thread first
      const threadResponse = await client.get(`/users/me/threads/${threadId}`);
      const messageIds = threadResponse.data.messages.map((msg: any) => msg.id);

      // Trash all messages in the thread
      const results = await Promise.all(
        messageIds.map(async (messageId: string) => {
          const response = await client.post(
            `/users/me/messages/${messageId}/trash`
          );
          return response.data;
        })
      );
      return results;
    });
  },

  async restoreFromTrash(messageIds: string[]) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const results = await Promise.all(
        messageIds.map(async (messageId) => {
          const response = await client.post(
            `/users/me/messages/${messageId}/untrash`
          );
          return response.data;
        })
      );
      return results;
    });
  },

  async restoreThreadFromTrash(threadId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      // Get all message IDs in the thread first
      const threadResponse = await client.get(`/users/me/threads/${threadId}`);
      const messageIds = threadResponse.data.messages.map((msg: any) => msg.id);

      // Untrash all messages in the thread
      const results = await Promise.all(
        messageIds.map(async (messageId: string) => {
          const response = await client.post(
            `/users/me/messages/${messageId}/untrash`
          );
          return response.data;
        })
      );
      return results;
    });
  },

  // Permanent delete operations
  async permanentDeleteMessage(messageId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.delete(`/users/me/messages/${messageId}`);
      return response.data;
    });
  },

  async permanentDeleteThread(threadId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      // Get all message IDs in the thread first
      const threadResponse = await client.get(`/users/me/threads/${threadId}`);
      const messageIds = threadResponse.data.messages.map((msg: any) => msg.id);

      // Permanently delete all messages in the thread
      const results = await Promise.all(
        messageIds.map(async (messageId: string) => {
          const response = await client.delete(
            `/users/me/messages/${messageId}`
          );
          return response.data;
        })
      );
      return results;
    });
  },

  // Spam operations
  async markAsSpam(messageIds: string[]) {
    const results = await Promise.all(
      messageIds.map((messageId) =>
        this.modifyMessageLabels(messageId, ["SPAM"], ["INBOX"])
      )
    );
    return results;
  },

  async markThreadAsSpam(threadId: string) {
    return this.modifyThreadLabels(threadId, ["SPAM"], ["INBOX"]);
  },

  async unmarkAsSpam(messageIds: string[]) {
    const results = await Promise.all(
      messageIds.map((messageId) =>
        this.modifyMessageLabels(messageId, ["INBOX"], ["SPAM"])
      )
    );
    return results;
  },

  async unmarkThreadAsSpam(threadId: string) {
    return this.modifyThreadLabels(threadId, ["INBOX"], ["SPAM"]);
  },

  // Get sent emails
  async getSentMessages(maxResults = 10) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages?maxResults=${maxResults}&q=in:sent`
      );
      return response.data;
    });
  },

  // Get trash emails
  async getTrashMessages(maxResults = 10) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages?maxResults=${maxResults}&q=in:trash`
      );
      return response.data;
    });
  },

  // Get spam emails
  async getSpamMessages(maxResults = 10) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/messages?maxResults=${maxResults}&q=in:spam`
      );
      return response.data;
    });
  },

  // Get sent threads
  async getSentThreads(maxResults = 30) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      // Use labelIds parameter to filter by SENT label
      const response = await client.get(
        `/users/me/threads?maxResults=${maxResults}&labelIds=SENT`
      );
      return response.data;
    });
  },

  // Get trash threads
  async getTrashThreads(maxResults = 30) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();

      try {
        console.log("Fetching trash threads...");
        // Use threads endpoint with proper query to get trash items
        const response = await client.get(
          `/users/me/threads?maxResults=${maxResults}&q=in:trash&includeSpamTrash=true`
        );
        console.log("Raw trash threads response:", {
          hasThreads: !!response.data.threads,
          threadCount: response.data.threads?.length || 0,
          resultSizeEstimate: response.data.resultSizeEstimate,
        });

        return response.data;
      } catch (error) {
        console.error("Error fetching trash threads:", error);

        try {
          // Fallback: Use labelIds approach
          const response = await client.get(
            `/users/me/threads?maxResults=${maxResults}&labelIds=TRASH&includeSpamTrash=true`
          );
          console.log("Fallback trash threads response:", response.data);
          return response.data;
        } catch (fallbackError) {
          console.error(
            "All trash thread fetching methods failed:",
            fallbackError
          );
          return { threads: [], resultSizeEstimate: 0 };
        }
      }
    });
  },

  // Get spam threads
  async getSpamThreads(maxResults = 30) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();

      try {
        console.log("Fetching spam threads...");
        // Use threads endpoint with proper query to get spam items
        const response = await client.get(
          `/users/me/threads?maxResults=${maxResults}&q=in:spam&includeSpamTrash=true`
        );
        console.log("Raw spam threads response:", {
          hasThreads: !!response.data.threads,
          threadCount: response.data.threads?.length || 0,
          resultSizeEstimate: response.data.resultSizeEstimate,
        });

        return response.data;
      } catch (error) {
        console.error("Error fetching spam threads:", error);

        try {
          // Fallback: Use labelIds approach
          const response = await client.get(
            `/users/me/threads?maxResults=${maxResults}&labelIds=SPAM&includeSpamTrash=true`
          );
          console.log("Fallback spam threads response:", response.data);
          return response.data;
        } catch (fallbackError) {
          console.error(
            "All spam thread fetching methods failed:",
            fallbackError
          );
          return { threads: [], resultSizeEstimate: 0 };
        }
      }
    });
  },

  // Get history using History API for incremental sync
  async getHistory(startHistoryId: string) {
    return retryWithBackoff(async () => {
      const client = await createAuthenticatedGmailClient();
      const response = await client.get(
        `/users/me/history?startHistoryId=${startHistoryId}&historyTypes=messageAdded&historyTypes=messageDeleted&historyTypes=labelAdded&historyTypes=labelRemoved`
      );
      return response.data;
    });
  },
};
