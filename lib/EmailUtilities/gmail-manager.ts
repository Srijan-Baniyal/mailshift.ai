import { google } from 'googleapis';
import { createMimeMessage } from 'mimetext';
import { 
  ManagerConfig, 
  OutgoingEmail, 
  CreateDraftData, 
  EmailSendResult,
  Sender,
} from './email-schemas';
import { sanitizeTipTapHtml, parseEmailRecipients } from './sanitize-html';

export class GmailManager {
  private gmailClient: any;
  private config: ManagerConfig;

  constructor(accessToken: string, config: Partial<ManagerConfig> = {}) {
    this.config = {
      auth: {
        accessToken,
        email: config.auth?.email,
        ...config.auth,
      },
    };
    
    // Create OAuth2 client
    const auth = new google.auth.OAuth2();
    auth.setCredentials({
      access_token: accessToken,
    });
    
    this.gmailClient = google.gmail({ version: 'v1', auth });
  }

  /**
   * Send an email using Gmail API
   */
  async sendEmail(data: OutgoingEmail): Promise<EmailSendResult> {
    try {
      const gmailMessage = await this.parseOutgoingMessage(data);
      
      const response = await this.gmailClient.users.messages.send({
        userId: 'me',
        requestBody: gmailMessage,
      });
      
      return {
        success: true,
        messageId: response.data.id,
        threadId: response.data.threadId,
      };
    } catch (error) {
      console.error('Error sending email:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create or update a draft
   */
  async createDraft(data: CreateDraftData): Promise<EmailSendResult> {
    try {
      const { html: message, inlineImages } = await sanitizeTipTapHtml(data.message);
      
      // Create MIME message for draft
      const msg = createMimeMessage();
      
      // Set sender
      const senderEmail = data.fromEmail || this.config.auth?.email || 'me';
      msg.setSender(senderEmail);
      
      // Parse and set recipients
      const toRecipients = parseEmailRecipients(data.to);
      if (toRecipients.length === 0) {
        throw new Error('No valid recipients found in To field');
      }
      
      msg.setRecipients(toRecipients.map(r => ({
        name: r.name || '',
        addr: r.email,
      })));
      
      // Add CC recipients if present
      if (data.cc) {
        const ccRecipients = parseEmailRecipients(data.cc);
        if (ccRecipients.length > 0) {
          msg.setCc(ccRecipients.map(r => ({
            name: r.name || '',
            addr: r.email,
          })));
        }
      }
      
      // Add BCC recipients if present
      if (data.bcc) {
        const bccRecipients = parseEmailRecipients(data.bcc);
        if (bccRecipients.length > 0) {
          msg.setBcc(bccRecipients.map(r => ({
            name: r.name || '',
            addr: r.email,
          })));
        }
      }
      
      msg.setSubject(data.subject);
      
      // Add HTML message content
      msg.addMessage({
        contentType: 'text/html',
        data: message,
      });
      
      // Handle inline images
      if (inlineImages.length > 0) {
        for (const image of inlineImages) {
          msg.addAttachment({
            inline: true,
            filename: image.cid,
            contentType: image.mimeType,
            data: image.data,
            headers: {
              'Content-ID': `<${image.cid}>`,
              'Content-Disposition': 'inline',
            },
          });
        }
      }
      
      // Handle file attachments
      if (data.attachments && data.attachments.length > 0) {
        for (const attachment of data.attachments) {
          msg.addAttachment({
            filename: attachment.name,
            contentType: attachment.type || 'application/octet-stream',
            data: attachment.base64,
          });
        }
      }
      
      // Generate MIME message
      const mimeMessage = msg.asRaw();
      const encodedMessage = Buffer.from(mimeMessage)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, ''); // URL-safe base64 for Gmail
      
      const requestBody = {
        message: {
          raw: encodedMessage,
          threadId: data.threadId,
        },
      };
      
      let response;
      
      if (data.id) {
        // Update existing draft
        response = await this.gmailClient.users.drafts.update({
          userId: 'me',
          id: data.id,
          requestBody,
        });
      } else {
        // Create new draft
        response = await this.gmailClient.users.drafts.create({
          userId: 'me',
          requestBody,
        });
      }
      
      return {
        success: true,
        messageId: response.data.id,
        threadId: response.data.message?.threadId,
      };
    } catch (error) {
      console.error('Error creating draft:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send an existing draft
   */
  async sendDraft(draftId: string, additionalData: Partial<OutgoingEmail> = {}): Promise<EmailSendResult> {
    try {
      const response = await this.gmailClient.users.drafts.send({
        userId: 'me',
        requestBody: {
          id: draftId,
        },
      });
      
      return {
        success: true,
        messageId: response.data.id,
        threadId: response.data.threadId,
      };
    } catch (error) {
      console.error('Error sending draft:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get a draft by ID
   */
  async getDraft(draftId: string) {
    try {
      const response = await this.gmailClient.users.drafts.get({
        userId: 'me',
        id: draftId,
        format: 'full',
      });
      
      return this.parseDraft(response.data);
    } catch (error) {
      console.error('Error getting draft:', error);
      return null;
    }
  }

  /**
   * Delete a draft
   */
  async deleteDraft(draftId: string): Promise<boolean> {
    try {
      await this.gmailClient.users.drafts.delete({
        userId: 'me',
        id: draftId,
      });
      return true;
    } catch (error) {
      console.error('Error deleting draft:', error);
      return false;
    }
  }

  /**
   * Parse outgoing message to Gmail MIME format
   */
  private async parseOutgoingMessage(data: OutgoingEmail) {
    const msg = createMimeMessage();
    
    // Set sender
    const senderEmail = data.fromEmail || this.config.auth?.email || 'me';
    msg.setSender(senderEmail);
    
    // Process and validate recipients
    const uniqueRecipients = new Set<string>();
    
    // TO recipients
    const toRecipients = data.to
      .filter((recipient: Sender) => {
        if (!recipient || !recipient.email) return false;
        const email = recipient.email.toLowerCase();
        if (!uniqueRecipients.has(email)) {
          uniqueRecipients.add(email);
          return true;
        }
        return false;
      })
      .map((recipient: Sender) => {
        const emailMatch = recipient.email.match(/<([^>]+)>/);
        const email = emailMatch ? emailMatch[1] : recipient.email;
        return {
          name: recipient.name || '',
          addr: email,
        };
      });
    
    if (toRecipients.length > 0) {
      msg.setRecipients(toRecipients);
    } else {
      throw new Error('No valid recipients found in To field');
    }
    
    // CC recipients (if any)
    if (Array.isArray(data.cc) && data.cc.length > 0) {
      const ccRecipients = data.cc
        .filter((recipient: Sender) => {
          const email = recipient.email.toLowerCase();
          if (!uniqueRecipients.has(email) && email !== senderEmail) {
            uniqueRecipients.add(email);
            return true;
          }
          return false;
        })
        .map((recipient: Sender) => ({
          name: recipient.name || '',
          addr: recipient.email,
        }));
      
      if (ccRecipients.length > 0) {
        msg.setCc(ccRecipients);
      }
    }
    
    // BCC recipients (if any)
    if (Array.isArray(data.bcc) && data.bcc.length > 0) {
      const bccRecipients = data.bcc
        .filter((recipient: Sender) => {
          const email = recipient.email.toLowerCase();
          if (!uniqueRecipients.has(email) && email !== senderEmail) {
            uniqueRecipients.add(email);
            return true;
          }
          return false;
        })
        .map((recipient: Sender) => ({
          name: recipient.name || '',
          addr: recipient.email,
        }));
      
      if (bccRecipients.length > 0) {
        msg.setBcc(bccRecipients);
      }
    }
    
    // Set subject
    msg.setSubject(data.subject);
    
    // Process HTML content and extract inline images
    const { html: processedMessage, inlineImages } = await sanitizeTipTapHtml(
      data.message.trim()
    );
    
    // Add main message content
    if (data.originalMessage) {
      msg.addMessage({
        contentType: 'text/html',
        data: `${processedMessage}${data.originalMessage}`,
      });
    } else {
      msg.addMessage({
        contentType: 'text/html',
        data: processedMessage,
      });
    }
    
    // Handle inline images with proper MIME headers
    if (inlineImages.length > 0) {
      for (const image of inlineImages) {
        msg.addAttachment({
          inline: true,
          filename: image.cid,
          contentType: image.mimeType,
          data: image.data,
          headers: {
            'Content-ID': `<${image.cid}>`,
            'Content-Disposition': 'inline',
          },
        });
      }
    }
    
    // Add custom headers (for threading, etc.)
    if (data.headers) {
      Object.entries(data.headers).forEach(([key, value]) => {
        if (value) {
          if (key.toLowerCase() === 'references' && typeof value === 'string') {
            // Special handling for References header (email threading)
            const refs = value
              .split(' ')
                         .map((ref: string) => {
                if (!ref.startsWith('<')) ref = `<${ref}`;
                if (!ref.endsWith('>')) ref = `${ref}>`;
                return ref;
              });
            msg.setHeader(key, refs.join(' '));
          } else if (typeof value === 'string') {
            msg.setHeader(key, value);
          }
        }
      });
    }
    
    // Handle file attachments
    if (data.attachments?.length > 0) {
      for (const file of data.attachments) {
        msg.addAttachment({
          filename: file.name,
          contentType: file.type || 'application/octet-stream',
          data: file.base64,
        });
      }
    }
    
    // Generate raw MIME message
    const emailContent = msg.asRaw();
    const encodedMessage = Buffer.from(emailContent).toString('base64');
    
    return {
      raw: encodedMessage,
    };
  }

  /**
   * Parse Gmail draft to application format
   */
  private async parseDraft(draft: any) {
    if (!draft.message) return null;
    
    const headers = draft.message.payload?.headers || [];
    
    // Extract recipients from headers
    const to = headers
      .find((h: any) => h.name === 'To')
      ?.value?.split(',')
      .map((e: string) => e.trim())
      .filter(Boolean) || [];
    
    const subject = headers.find((h: any) => h.name === 'Subject')?.value;
    const cc = headers.find((h: any) => h.name === 'Cc')?.value?.split(',') || [];
    const bcc = headers.find((h: any) => h.name === 'Bcc')?.value?.split(',') || [];
    
    // Extract message body
    let messageBody = '';
    if (draft.message.payload?.parts) {
      messageBody = this.findHtmlBody(draft.message.payload.parts);
    } else if (draft.message.payload?.body?.data) {
      messageBody = draft.message.payload.body.data;
    }
    
    // Decode base64 content
    if (messageBody) {
      messageBody = Buffer.from(messageBody, 'base64').toString('utf-8');
    }
    
    return {
      id: draft.id,
      to,
      cc,
      bcc,
      subject: subject ? subject.replace(/"/g, '').trim() : '',
      content: messageBody,
      rawMessage: draft.message,
    };
  }

  /**
   * Find HTML body in message parts
   */
  private findHtmlBody(parts: any[]): string {
    for (const part of parts) {
      if (part.mimeType === 'text/html' && part.body?.data) {
        return part.body.data;
      }
      if (part.parts) {
        const htmlBody = this.findHtmlBody(part.parts);
        if (htmlBody) return htmlBody;
      }
    }
    return '';
  }
}
