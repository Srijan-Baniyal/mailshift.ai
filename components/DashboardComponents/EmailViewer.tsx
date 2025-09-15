"use client";

import React, { useEffect, useRef } from "react";

interface EmailViewerProps {
  html: string | null;
  text: string;
  height?: string | number;
}

export default function EmailViewer({ html, text, height = "100%" }: EmailViewerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    // Build comprehensive HTML wrapper with proper font support for icons and special characters
    const bodyHtml = html
      ? html
      : `<div style="padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,'Helvetica Neue',Arial,sans-serif;white-space:pre-wrap;">${escapeHtml(
          text
        )}</div>`;

    // Enhanced CSS with comprehensive font stack and icon support
    const enhancedStyles = `
      <style>
        /* Comprehensive font stack for better icon and character support */
        * {
          font-family:
            system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Helvetica Neue, Arial,
            sans-serif,
            "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji",
            "Segoe UI Symbol", "Noto Sans Symbols", "Android Emoji",
            "EmojiSymbols", "Symbols", "Apple Symbols";
        }
        
        /* Ensure special characters and icons display properly */
        .icon, .emoji, [class*="icon"], [class*="emoji"] {
          font-family:
            "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji",
            "Segoe UI Symbol", "Noto Sans Symbols", "Android Emoji",
            "EmojiSymbols", "Symbols", "Apple Symbols", sans-serif !important;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        
        /* Fallback for unknown characters */
        .unknown-char {
          font-family: "Noto Sans Symbols", "Segoe UI Symbol", "Apple Symbols", sans-serif;
        }
        
        /* Ensure proper text rendering */
        body {
          margin: 0;
          padding: 0;
          line-height: 1.5;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        
        /* Preserve original email styling but ensure font inheritance */
        [style*="font-family"] {
          font-family: inherit;
        }
        
        /* Handle icon fonts and special symbols */
        @font-face {
          font-family: 'EmailIcons';
          src: local('Apple Symbols'), local('Segoe UI Symbol'), local('Noto Sans Symbols');
        }
        
        .icon-font {
          font-family: 'EmailIcons', system-ui, -apple-system, sans-serif;
        }
      </style>
    `;

    const final = `<!doctype html><html><head>
      <base target="_blank">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      ${enhancedStyles}
    </head><body style="margin:0">${bodyHtml}</body></html>`;

    // Use srcdoc if available (clean and simple). Fallback to document.write.
    try {
      // Setting srcdoc avoids cross-origin issues for same-origin content
      iframe.srcdoc = final;
    } catch (e) {
      doc.open();
      doc.write(final);
      doc.close();
    }
  }, [html, text]);

  return (
    <iframe
      ref={iframeRef}
      title="Email content"
      sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin"
      style={{ width: "100%", height: typeof height === "number" ? `${height}px` : height, border: "0" }}
    />
  );
}

function escapeHtml(unsafe: string) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
