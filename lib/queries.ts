import { useQuery } from '@tanstack/react-query';
import { apiClient } from './api-client';

// Type definitions
export interface Message {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

export interface MessageWithMetadata {
  success: boolean;
  data: {
    messages: Message[];
  };
  error?: string;
}

export interface FullMessage {
  success: boolean;
  data: any;
  error?: string;
}

export interface GmailStats {
  inbox: {
    totalMessages: number;
    totalThreads: number;
    unreadMessages: number;
    unreadThreads: number;
    readMessages: number;
    readThreads: number;
    unreadPercentage: number;
    readPercentage: number;
    labelInfo: {
      id: string;
      name: string;
      type: string;
      listVisibility: string;
      messageVisibility: string;
    };
  };
  otherLabels: {
    [key: string]: {
      id: string;
      name: string;
      type: string;
      messagesTotal: number;
      messagesUnread: number;
      threadsTotal: number;
      threadsUnread: number;
      listVisibility: string;
      messageVisibility: string;
    };
  };
  profile: {
    emailAddress: string;
    messagesTotal: number;
    threadsTotal: number;
    historyId: string;
  };
  timestamp: string;
}

// Query functions
const fetchMessagesWithMetadata = async (): Promise<MessageWithMetadata> => {
  try {
    const response = await apiClient.get('/mails/list?query=in:inbox&maxResults=10');
    return response.data;
  } catch (error: any) {
    console.error("Error getting messages with metadata:", error);
    if (error.response?.data) {
      return error.response.data;
    }
    return { 
      success: false, 
      data: { messages: [] },
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
};

const fetchFullMessage = async (messageId: string): Promise<FullMessage> => {
  try {
    const response = await apiClient.get(`/mails/detail/${messageId}?format=full`);
    return response.data;
  } catch (error: any) {
    console.error("Error getting full message:", error);
    if (error.response?.data) {
      return error.response.data;
    }
    return { 
      success: false, 
      data: null,
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
};

const fetchGmailStats = async (): Promise<GmailStats> => {
  try {
    const response = await apiClient.get('/mails/stats');
    
    if (response.data.error) {
      throw new Error(response.data.error);
    }
    
    return response.data;
  } catch (error:any) {
    if (error.response) {
      throw new Error(`Failed to fetch Gmail stats: ${error.response.statusText}`);
    }
    throw error;
  }
};

// React Query hooks
export const useMessagesWithMetadata = () => {
  return useQuery({
    queryKey: ['messages-with-metadata'],
    queryFn: fetchMessagesWithMetadata,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });
};

export const useFullMessage = (messageId: string, enabled = true) => {
  return useQuery({
    queryKey: ['full-message', messageId],
    queryFn: () => fetchFullMessage(messageId),
    enabled: enabled && !!messageId,
    staleTime: 300000, // 5 minutes - messages don't change often
  });
};

export const useGmailStats = () => {
  return useQuery({
    queryKey: ['gmail-stats'],
    queryFn: fetchGmailStats,
    refetchInterval: 10000, // Refetch every 10 seconds
    refetchIntervalInBackground: true,
    staleTime: 5000, // Consider data stale after 5 seconds
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};

// Thread-related types and functions
export interface ThreadMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  labelIds: string[];
  internalDate: string;
}

export interface EmailThread {
  threadId: string;
  subject: string;
  cleanSubject: string;
  snippet: string;
  messageCount: number;
  hasUnread: boolean;
  latestDate: string;
  latestInternalDate: string;
  participants: string[];
  latestFrom: string;
  messages: ThreadMessage[];
  summary: {
    totalMessages: number;
    unreadCount: number;
    participants: number;
    dateRange: {
      latest: string;
      oldest: string;
    };
  };
}

export interface ThreadsData {
  success: boolean;
  data: {
    threads: EmailThread[];
    totalThreads: number;
    threadsWithMultipleMessages: number;
    unreadThreads: number;
  };
  error?: string;
}

const fetchEmailThreads = async (): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get('/mails/detail/threads?query=in:inbox&maxResults=20');
    return response.data;
  } catch (error: any) {
    console.error("Error getting email threads:", error);
    if (error.response?.data) {
      return error.response.data;
    }
    return { 
      success: false, 
      data: { 
        threads: [], 
        totalThreads: 0, 
        threadsWithMultipleMessages: 0, 
        unreadThreads: 0 
      },
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
};

export const useEmailThreads = () => {
  return useQuery({
    queryKey: ['email-threads'],
    queryFn: fetchEmailThreads,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });
};

// Fetch thread messages for a specific threadId
const fetchThreadMessages = async (threadId: string): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get(`/mails/detail/threads?query=in:inbox&maxResults=10&threadId=${threadId}`);
    return response.data;
  } catch (error: any) {
    console.error("Error getting thread messages:", error);
    if (error.response?.data) {
      return error.response.data;
    }
    return { 
      success: false, 
      data: { 
        threads: [], 
        totalThreads: 0, 
        threadsWithMultipleMessages: 0, 
        unreadThreads: 0 
      },
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
};

export const useThreadMessages = (threadId: string, enabled = true) => {
  return useQuery({
    queryKey: ['thread-messages', threadId],
    queryFn: () => fetchThreadMessages(threadId),
    enabled: enabled && !!threadId,
    staleTime: 300000, // 5 minutes - thread messages don't change often
  });
};

// Function to download attachment
export const downloadAttachment = async (messageId: string, attachmentId: string): Promise<any> => {
  try {
    const response = await apiClient.get(`/mails/detail/attachments?messageId=${messageId}&attachmentId=${attachmentId}`);
    return response.data;
  } catch (error: any) {
    console.error("Error downloading attachment:", error);
    throw error;
  }
};
