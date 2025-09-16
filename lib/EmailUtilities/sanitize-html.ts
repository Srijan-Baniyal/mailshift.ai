import { v4 as uuidv4 } from 'uuid';
import { InlineImage } from './EmailUtilities/email-schemas';

/**
 * Sanitizes TipTap HTML content and extracts inline images for MIME processing
 * Converts data: URLs to CID references for email compatibility
 */
export const sanitizeTipTapHtml = async (html: string): Promise<{
  html: string;
  inlineImages: InlineImage[];
}> => {
  const inlineImages: InlineImage[] = [];
  
  if (!html || html.trim() === '') {
    return { html: '', inlineImages: [] };
  }
  
  // Extract and convert inline images to CID references
  const processedHtml = html.replace(
    /<img[^>]+src=["']data:([^;]+);base64,([^"']+)["'][^>]*>/gi,
    (match, mimeType, base64Data) => {
      const cid = `image_${uuidv4()}@0.email`;
      inlineImages.push({
        cid,
        data: base64Data,
        mimeType,
      });
      
      // Replace with CID reference
      return match.replace(/src=["']data:[^"']+["']/i, `src="cid:${cid}"`);
    }
  );
  
  // Basic HTML sanitization - remove potentially dangerous elements
  const sanitizedHtml = processedHtml
    // Remove script tags and their content
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    // Remove event handlers
    .replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '')
    // Remove javascript: links
    .replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"')
    // Remove form elements that might be problematic
    .replace(/<(form|input|textarea|select|button)[^>]*>/gi, '')
    .replace(/<\/(form|input|textarea|select|button)>/gi, '')
    // Remove object and embed tags
    .replace(/<(object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
    // Remove iframe except for safe domains (optional - you might want to be more restrictive)
    .replace(/<iframe(?![^>]*src=["']https:\/\/(www\.)?(youtube\.com|vimeo\.com))[^>]*>[\s\S]*?<\/iframe>/gi, '');
  
  return {
    html: sanitizedHtml.trim(),
    inlineImages,
  };
};

/**
 * Escapes HTML entities to prevent XSS
 */
export const escapeHtml = (unsafe: string): string => {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

/**
 * Strips HTML tags and returns plain text
 */
export const stripHtml = (html: string): string => {
  return html
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/&nbsp;/g, ' ') // Replace non-breaking spaces
    .replace(/&amp;/g, '&') // Decode common entities
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .trim();
};

/**
 * Validates email address format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Parses email recipients from various formats
 */
export const parseEmailRecipients = (input: string): Array<{ name?: string; email: string }> => {
  if (!input || input.trim() === '') return [];
  
  const recipients = input.split(/[,;]/).map(recipient => recipient.trim()).filter(Boolean);
  
  return recipients.map(recipient => {
    // Handle "Name <email@domain.com>" format
    const match = recipient.match(/^(.+?)\s*<([^>]+)>$/);
    if (match) {
      const [, name, email] = match;
      return {
        name: name.trim().replace(/^["']|["']$/g, ''), // Remove quotes
        email: email.trim(),
      };
    }
    
    // Handle plain email format
    if (isValidEmail(recipient)) {
      return { email: recipient };
    }
    
    // Invalid format, still return it but it will fail validation later
    return { email: recipient };
  }).filter(recipient => recipient.email);
};

/**
 * Formats recipients for display
 */
export const formatEmailRecipients = (recipients: Array<{ name?: string; email: string }>): string => {
  return recipients.map(recipient => {
    if (recipient.name && recipient.name.trim() !== '') {
      return `${recipient.name} <${recipient.email}>`;
    }
    return recipient.email;
  }).join(', ');
};
