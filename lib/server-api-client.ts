import axios from 'axios';
import { getOAuthToken } from './auth';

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
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(`/users/me/messages?maxResults=${maxResults}&q=${query}`);
    return response.data;
  },

  async getMessage(messageId: string, format = 'full') {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(`/users/me/messages/${messageId}?format=${format}`);
    return response.data;
  },

  async getMessageWithMetadata(messageId: string) {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(
      `/users/me/messages/${messageId}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
    );
    return response.data;
  },

  async getLabels() {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get('/users/me/labels');
    return response.data;
  },

  async getProfile() {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get('/users/me/profile');
    return response.data;
  },

  async getMessagesForLabel(labelId: string) {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(`/users/me/messages?labelIds=${labelId}`);
    return response.data;
  },

  async getThreadsForLabel(labelId: string) {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(`/users/me/threads?labelIds=${labelId}`);
    return response.data;
  },

  async getUnreadMessages(labelId: string) {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(`/users/me/messages?labelIds=${labelId}&q=is:unread`);
    return response.data;
  },

  async getUnreadThreads(labelId: string) {
    const client = await createAuthenticatedGmailClient();
    const response = await client.get(`/users/me/threads?labelIds=${labelId}&q=is:unread`);
    return response.data;
  },
};
