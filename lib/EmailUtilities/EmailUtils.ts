// @ts-ignore
import { CssSanitizer } from '@barkleapp/css-sanitizer';
import sanitizeHtml from 'sanitize-html';
import * as cheerio from 'cheerio';

const sanitizer = new CssSanitizer();

interface ProcessEmailOptions {
  html: string;
  shouldLoadImages: boolean;
  theme: 'light' | 'dark';
}

export function decodeBase64(str: string): string {
  try {
    // Normalize URL-safe base64 and pad to length divisible by 4
    const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "===".slice((base64.length + 3) % 4);

    // Server-side (Node.js) – prefer Buffer for performance & simplicity
    if (typeof Buffer !== "undefined") {
      return Buffer.from(padded, "base64").toString("utf8");
    }

    // Browser fallback
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    // In case of malformed input fall back to original string so the app doesn’t crash
    return str;
  }
}

export function extractEmailBody(message: any): { html: string; text: string } {
  const payload = message.payload;

  const findBody = (part: any): { text: string; html: string } => {
    let textBody = "";
    let htmlBody = "";

    if (part.body?.data) {
      const decoded = decodeBase64(part.body.data);
      if (part.mimeType === "text/plain") textBody = decoded;
      else if (part.mimeType === "text/html") htmlBody = decoded;
      else textBody = decoded;
    }

    if (part.parts) {
      for (const sub of part.parts) {
        const result = findBody(sub);
        if (result.text && !textBody) textBody = result.text;
        if (result.html && !htmlBody) htmlBody = result.html;
      }
    }
    return { text: textBody, html: htmlBody };
  };

  const { text, html } = findBody(payload);

  return {
    text: text || message.snippet || "No content available",
    html: html || "",
  };
}

export function extractHeaders(message: any) {
  const headers = message.payload?.headers || [];
  return {
    subject: headers.find((h: any) => h.name === "Subject")?.value || "No Subject",
    from: headers.find((h: any) => h.name === "From")?.value || "Unknown Sender",
    to: headers.find((h: any) => h.name === "To")?.value || "",
    date: headers.find((h: any) => h.name === "Date")?.value || "",
  };
}

export interface EmailAttachment {
  attachmentId: string;
  filename: string;
  mimeType: string;
  size: number;
}

export function extractAttachments(message: any): EmailAttachment[] {
  const attachments: EmailAttachment[] = [];

  const findAttachments = (part: any) => {
    if (part.filename && part.body?.attachmentId) {
      attachments.push({
        attachmentId: part.body.attachmentId,
        filename: part.filename,
        mimeType: part.mimeType || 'application/octet-stream',
        size: part.body.size || 0,
      });
    }

    if (part.parts) {
      for (const subPart of part.parts) {
        findAttachments(subPart);
      }
    }
  };

  if (message.payload) {
    findAttachments(message.payload);
  }

  return attachments;
}

// Server-side: Heavy lifting, preference-independent processing
export function preprocessEmailHtml(html: string): string {
  const sanitizeConfig: sanitizeHtml.IOptions = {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'img',
      'title',
      'details',
      'summary',
      'style',
      'span',
      'div',
      'i',
      'b',
      'strong',
      'em',
      'u',
      'br',
      'p',
      'hr',
    ]),

    allowedAttributes: {
      '*': [
        'class',
        'style',
        'align',
        'valign',
        'width',
        'height',
        'cellpadding',
        'cellspacing',
        'border',
        'bgcolor',
        'colspan',
        'rowspan',
        'aria-label',
        'role',
        'data-*',
      ],
      a: ['href', 'name', 'target', 'rel', 'class', 'style'],
      img: ['src', 'alt', 'width', 'height', 'class', 'style'],
      span: ['class', 'style', 'data-icon', 'data-emoji'],
      div: ['class', 'style', 'data-icon', 'data-emoji'],
      i: ['class', 'style', 'data-icon', 'data-emoji'],
      b: ['class', 'style', 'data-icon', 'data-emoji'],
      strong: ['class', 'style', 'data-icon', 'data-emoji'],
      em: ['class', 'style', 'data-icon', 'data-emoji'],
      u: ['class', 'style', 'data-icon', 'data-emoji'],
    },

    // Allow only safe schemes - no blob for security
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'data', 'cid'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'data', 'cid'],
    },

    transformTags: {
      a: (tagName, attribs) => {
        return {
          tagName,
          attribs: {
            ...attribs,
            target: attribs.target || '_blank',
            rel: 'noopener noreferrer',
          },
        };
      },
    },

    // Preserve special characters and icon-related content
    textFilter: (text) => {
      // Preserve emoji and special characters (remove the regex that was filtering them out)
      return text;
    },
  };

  const sanitized = sanitizeHtml(html, sanitizeConfig);
  const $ = cheerio.load(sanitized);

  $('style').each((_, el) => {
    const css = $(el).html() || '';
    const safe = sanitizer.sanitizeCss(css, {
      allowedProperties: [
        'color',
        'background-color',
        'font-size',
        'margin',
        'padding',
        'text-align',
        'border',
        'display',
      ],
      disallowedAtRules: ['import', 'keyframes'],
      disallowedFunctions: ['expression', 'url'],
    });
    $(el).html(safe);
  });

  // Collapse quoted text (structure only, no theme colors)
  const collapseQuoted = (selector: string) => {
    $(selector).each((_, el) => {
      const $el = $(el);
      if ($el.parents('details.quoted-toggle').length) return;

      const innerHtml = $el.html();
      if (typeof innerHtml !== 'string') return;
      const detailsHtml = `<details class="quoted-toggle" style="margin-top:1em;">
          <summary style="cursor:pointer;" data-theme-color="muted">
            Show quoted text
          </summary>
          ${innerHtml}
        </details>`;

      $el.replaceWith(detailsHtml);
    });
  };

  collapseQuoted('blockquote');
  collapseQuoted('.gmail_quote');

  // Remove unwanted elements
  $('title').remove();
  $('img[width="1"][height="1"]').remove();
  $('img[width="0"][height="0"]').remove();

  // Remove preheader content
  $('.preheader, .preheaderText, [class*="preheader"]').each((_, el) => {
    const $el = $(el);
    const style = $el.attr('style') || '';
    if (
      style.includes('display:none') ||
      style.includes('display: none') ||
      style.includes('font-size:0') ||
      style.includes('font-size: 0') ||
      style.includes('line-height:0') ||
      style.includes('line-height: 0') ||
      style.includes('max-height:0') ||
      style.includes('max-height: 0') ||
      style.includes('mso-hide:all') ||
      style.includes('opacity:0') ||
      style.includes('opacity: 0')
    ) {
      $el.remove();
    }
  });

  return $.html();
}

// Client-side: Light styling + image preferences
export function applyEmailPreferences(
  preprocessedHtml: string,
  theme: 'dark' | 'light',
  shouldLoadImages: boolean,
): { processedHtml: string; hasBlockedImages: boolean } {
  let hasBlockedImages = false;
  const isDarkTheme = theme === 'dark';

  const $ = cheerio.load(preprocessedHtml);

  // Handle image blocking if needed
  if (!shouldLoadImages) {
    $('img').each((_, el) => {
      const $img = $(el);
      const src = $img.attr('src');

      // Allow CID images (inline attachments)
      if (src && !src.startsWith('cid:')) {
        hasBlockedImages = true;
        $img.replaceWith(`<span style="display:none;"><!-- blocked image: ${src} --></span>`);
      }
    });
  }

  const html = $.html();

  // Apply theme-specific styles
  const themeStyles = `
    <style type="text/css">
      :host {
        display: block;
        line-height: 1.5;
        background-color: ${isDarkTheme ? '#1A1A1A' : '#ffffff'};
        color: #000000;
      }

      *, *::before, *::after {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 0;
        font-family:
          system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Helvetica Neue, Arial,
          sans-serif,
          "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji",
          "Segoe UI Symbol", "Noto Sans Symbols", "Android Emoji",
          "EmojiSymbols", "Symbols", "Apple Symbols";
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }

      a {
        cursor: pointer;
        color: ${isDarkTheme ? '#60a5fa' : '#2563eb'};
        text-decoration: underline;
      }

      table {
        border-collapse: collapse;
      }

      ::selection {
        background: #b3d4fc;
        text-shadow: none;
      }

      /* Enhanced icon and emoji support */
      .icon, .emoji, [class*="icon"], [class*="emoji"], [data-icon], [data-emoji] {
        font-family:
          "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji",
          "Segoe UI Symbol", "Noto Sans Symbols", "Android Emoji",
          "EmojiSymbols", "Symbols", "Apple Symbols", sans-serif !important;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        display: inline-block;
      }

      /* Fallback for unknown characters */
      .unknown-char, .missing-glyph {
        font-family: "Noto Sans Symbols", "Segoe UI Symbol", "Apple Symbols", sans-serif;
        background: ${isDarkTheme ? '#374151' : '#f3f4f6'};
        padding: 2px 4px;
        border-radius: 3px;
        border: 1px solid ${isDarkTheme ? '#4b5563' : '#d1d5db'};
      }

      /* Preserve original email styling but ensure font inheritance */
      [style*="font-family"] {
        font-family: inherit;
      }

      /* Styling for collapsed quoted text */
      details.quoted-toggle {
        border-left: 2px solid ${isDarkTheme ? '#374151' : '#d1d5db'};
        padding-left: 8px;
        margin-top: 0.75rem;
      }

      details.quoted-toggle summary {
        cursor: pointer;
        color: ${isDarkTheme ? '#9CA3AF' : '#6B7280'};
        list-style: none;
        user-select: none;
      }

      details.quoted-toggle summary::-webkit-details-marker {
        display: none;
      }

      [data-theme-color="muted"] {
        color: ${isDarkTheme ? '#9CA3AF' : '#6B7280'};
      }

      /* Ensure proper rendering for icon fonts */
      @font-face {
        font-family: 'EmailIcons';
        src: local('Apple Symbols'), local('Segoe UI Symbol'), local('Noto Sans Symbols');
      }

      .icon-font {
        font-family: 'EmailIcons', system-ui, -apple-system, sans-serif;
      }
    </style>
  `;

  const finalHtml = `${themeStyles}${html}`;

  return {
    processedHtml: finalHtml,
    hasBlockedImages,
  };
}

// Original function for backward compatibility
export function processEmailHtml({ html, shouldLoadImages, theme }: ProcessEmailOptions): {
  processedHtml: string;
  hasBlockedImages: boolean;
} {
  const preprocessed = preprocessEmailHtml(html);
  return applyEmailPreferences(preprocessed, theme, shouldLoadImages);
}

// Legacy function for backward compatibility
export function sanitizeEmailHtml(html: string): string {
  return sanitizeHtml(sanitizeHtml(html), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2"]),
    allowedAttributes: {
      a: ["href", "name", "target"],
      img: ["src", "alt", "width", "height"],
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener" }),
    },
  });
}