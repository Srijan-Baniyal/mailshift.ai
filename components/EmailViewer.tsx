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

    // Build minimal HTML wrapper with a base tag so links open in a new tab
    const bodyHtml = html
      ? html
      : `<div style="padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,'Helvetica Neue',Arial;white-space:pre-wrap;">${escapeHtml(
          text
        )}</div>`;

    const final = `<!doctype html><html><head><base target="_blank"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">${bodyHtml}</body></html>`;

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
