import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/EmailUtilities/api-client';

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

const fetchCachedGmailStats = async (): Promise<GmailStats> => {
  try {
    const response = await apiClient.get('/mails/stats/cached');
    if (!response.data || response.status === 204) {
      throw new Error('No cached stats');
    }
    if (response.data.error) {
      throw new Error(response.data.error);
    }
    return response.data;
  } catch (error:any) {
    if (error.response) {
      throw new Error(`Failed to fetch cached stats: ${error.response.statusText}`);
    }
    throw error;
  }
};

// React Query hooks
export const useMessagesWithMetadata = (enabled = true) => {
  return useQuery({
    queryKey: ['messages-with-metadata'],
    queryFn: fetchMessagesWithMetadata,
    enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Refetch every minute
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

export const useGmailStats = (enabled = true) => {
  return useQuery({
    queryKey: ['gmail-stats'],
    queryFn: fetchGmailStats,
    enabled,
    refetchInterval: enabled ? 10000 : false, // Refetch every 10 seconds
    refetchIntervalInBackground: true,
    staleTime: 5000, // Consider data stale after 5 seconds
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};

export const useCachedGmailStats = (enabled = true) => {
  return useQuery({
    queryKey: ['gmail-stats-cached'],
    queryFn: fetchCachedGmailStats,
    enabled,
    refetchInterval: enabled ? 10000 : false,
    refetchIntervalInBackground: true,
    staleTime: 5000,
    retry: 1,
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

const fetchEmailThreads = async (query: string): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get(`/mails/detail/threads?query=${query}&maxResults=30`);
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

export const useEmailThreads = (query: string, enabled = true) => {
  return useQuery({
    queryKey: ['email-threads', query],
    queryFn: () => fetchEmailThreads(query),
    enabled: enabled && !!query, // Only fetch when a query is provided
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Refetch every minute
  });
};

// Fetch thread messages for a specific threadId
const fetchThreadMessages = async (threadId: string): Promise<ThreadsData> => {
  try {
    // Use the dedicated thread endpoint that gets messages directly from Gmail thread API
    const response = await apiClient.get(`/mails/thread/${threadId}`);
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

// Functions for marking emails as read/unread
export interface MarkEmailOptions {
  messageIds?: string[];
  threadId?: string;
}

export const markAsRead = async (options: MarkEmailOptions): Promise<any> => {
  try {
    const response = await apiClient.post('/mails/mark-read', options);
    return response.data;
  } catch (error: any) {
    console.error("Error marking as read:", error);
    throw error;
  }
};

export const markAsUnread = async (options: MarkEmailOptions): Promise<any> => {
  try {
    const response = await apiClient.post('/mails/mark-unread', options);
    return response.data;
  } catch (error: any) {
    console.error("Error marking as unread:", error);
    throw error;
  }
};

// Trash operations
export interface TrashOptions {
  messageIds?: string[];
  threadId?: string;
  action: 'move_to_trash' | 'restore_from_trash' | 'permanent_delete';
}

export const trashOperation = async (options: TrashOptions): Promise<any> => {
  try {
    const response = await apiClient.post('/mails/trash', options);
    return response.data;
  } catch (error: any) {
    console.error("Error with trash operation:", error);
    throw error;
  }
};

// Spam operations
export interface SpamOptions {
  messageIds?: string[];
  threadId?: string;
  action: 'mark_as_spam' | 'unmark_as_spam';
}

export const spamOperation = async (options: SpamOptions): Promise<any> => {
  try {
    const response = await apiClient.post('/mails/spam', options);
    return response.data;
  } catch (error: any) {
    console.error("Error with spam operation:", error);
    throw error;
  }
};

// Fetch functions for different email types
const fetchSentThreads = async (): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get('/mails/sent?maxResults=30');
    return response.data;
  } catch (error: any) {
    console.error("Error getting sent threads:", error);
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

const fetchTrashThreads = async (): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get('/mails/trash?maxResults=30');
    return response.data;
  } catch (error: any) {
    console.error("Error getting trash threads:", error);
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

const fetchSpamThreads = async (): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get('/mails/spam?maxResults=30');
    return response.data;
  } catch (error: any) {
    console.error("Error getting spam threads:", error);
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

const fetchDraftThreads = async (): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get('/mails/detail/threads?query=in:draft&maxResults=30');
    return response.data;
  } catch (error: any) {
    console.error("Error getting draft threads:", error);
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

const fetchUnreadThreads = async (): Promise<ThreadsData> => {
  try {
    const response = await apiClient.get('/mails/detail/threads?query=is:unread&maxResults=30');
    return response.data;
  } catch (error: any) {
    console.error("Error getting unread threads:", error);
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

// React Query hooks for new functionality
export const useSentThreads = (enabled = true) => {
  return useQuery({
    queryKey: ['sent-threads'],
    queryFn: fetchSentThreads,
    enabled: enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Only refetch when enabled
  });
};

export const useTrashThreads = (enabled = true) => {
  return useQuery({
    queryKey: ['trash-threads'],
    queryFn: fetchTrashThreads,
    enabled: enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Only refetch when enabled
  });
};

export const useUnreadThreads = (enabled = true) => {
  return useQuery({
    queryKey: ['unread-threads'],
    queryFn: fetchUnreadThreads,
    enabled: enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Only refetch when enabled
  });
};

export const useSpamThreads = (enabled = true) => {
  return useQuery({
    queryKey: ['spam-threads'],
    queryFn: fetchSpamThreads,
    enabled: enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Only refetch when enabled
  });
};

export const useDraftThreads = (enabled = true) => {
  return useQuery({
    queryKey: ['draft-threads'],
    queryFn: fetchDraftThreads,
    enabled: enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: enabled ? 60000 : false, // Only refetch when enabled
  });
};
