import { z } from 'zod';

// Sender/Recipient schema
export const senderSchema = z.object({
  name: z.string().optional(),
  email: z.email(),
});

export type Sender = z.infer<typeof senderSchema>;

// Serialized file schema for attachments
export const serializedFileSchema = z.object({
  name: z.string(),
  type: z.string(), // MIME type
  size: z.number(),
  lastModified: z.number(),
  base64: z.string(),
});

export type SerializedFile = z.infer<typeof serializedFileSchema>;

// Draft data schema
export const createDraftSchema = z.object({
  to: z.string(),
  cc: z.string().optional(),
  bcc: z.string().optional(),
  subject: z.string(),
  message: z.string(),
  attachments: z.array(serializedFileSchema).optional().default([]),
  id: z.string().nullable(), // null = new, string = update existing
  threadId: z.string().nullable(),
  fromEmail: z.string().nullable(),
});

export type CreateDraftData = z.infer<typeof createDraftSchema>;

// Outgoing email schema
export const outgoingEmailSchema = z.object({
  to: z.array(senderSchema),
  subject: z.string(),
  message: z.string(),
  attachments: z.array(serializedFileSchema).optional().default([]),
  headers: z.record(z.string(), z.string()).optional().default({}),
  cc: z.array(senderSchema).optional(),
  bcc: z.array(senderSchema).optional(),
  threadId: z.string().optional(),
  fromEmail: z.string().optional(),
  draftId: z.string().optional(),
  scheduleAt: z.string().optional(),
  originalMessage: z.string().optional(), // For replies/forwards
});

export type OutgoingEmail = z.infer<typeof outgoingEmailSchema>;

// Email attachment schema
export const attachmentSchema = z.object({
  attachmentId: z.string(),
  filename: z.string(),
  mimeType: z.string(),
  size: z.number(),
  body: z.string(), // base64 encoded
});

export type EmailAttachment = z.infer<typeof attachmentSchema>;

// Email thread schema
export const emailThreadSchema = z.object({
  id: z.string(),
  historyId: z.string(),
  messages: z.array(z.object({
    id: z.string(),
    threadId: z.string(),
    labelIds: z.array(z.string()),
    snippet: z.string(),
    historyId: z.string(),
    internalDate: z.string(),
    sizeEstimate: z.number(),
    subject: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    date: z.string().optional(),
    body: z.string().optional(),
    attachments: z.array(attachmentSchema).optional(),
  })),
});

export type EmailThread = z.infer<typeof emailThreadSchema>;

// Inline image schema for HTML processing
export const inlineImageSchema = z.object({
  cid: z.string(),
  data: z.string(), // base64
  mimeType: z.string(),
});

export type InlineImage = z.infer<typeof inlineImageSchema>;

// Manager config schema
export const managerConfigSchema = z.object({
  auth: z.object({
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
    accessToken: z.string().optional(),
    refreshToken: z.string().optional(),
    email: z.string().optional(),
  }).optional(),
});

export type ManagerConfig = z.infer<typeof managerConfigSchema>;

// Email sending result schema
export const emailSendResultSchema = z.object({
  success: z.boolean(),
  messageId: z.string().optional(),
  threadId: z.string().optional(),
  error: z.string().optional(),
  queued: z.boolean().optional(),
  sendAt: z.number().optional(),
});

export type EmailSendResult = z.infer<typeof emailSendResultSchema>;

// File serialization utility function
export const serializeFiles = async (files: File[]): Promise<SerializedFile[]> => {
  return await Promise.all(
    files.map(async (file) => {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onloadend = () => {
          const base64String = reader.result as string;
          resolve(base64String.split(',')[1]!); // Remove data URL prefix
        };
        reader.readAsDataURL(file);
      });
      
      return {
        name: file.name,
        type: file.type,
        size: file.size,
        lastModified: file.lastModified,
        base64,
      };
    }),
  );
};

// Convert serialized files back to File objects for processing
export const deserializeFiles = (serializedFiles: SerializedFile[]): File[] => {
  return serializedFiles.map((serializedFile) => {
    const byteCharacters = atob(serializedFile.base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: serializedFile.type });
    
    return new File([blob], serializedFile.name, {
      type: serializedFile.type,
      lastModified: serializedFile.lastModified,
    });
  });
};
