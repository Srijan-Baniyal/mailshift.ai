"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/icons";
import { useTheme } from "next-themes";

type EmailTheme = 'light' | 'dark' | 'auto';

interface EmailViewerProps {
  html: string | null;
  text: string;
  height?: string | number;
}

// Custom hook for email-specific theme management
function useEmailTheme() {
  const [emailTheme, setEmailTheme] = useState<EmailTheme>('auto');
  const { theme: systemTheme } = useTheme();

  // Load theme from localStorage on component mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('mailshift-email-theme') as EmailTheme;
    if (savedTheme && ['light', 'dark', 'auto'].includes(savedTheme)) {
      setEmailTheme(savedTheme);
    }
  }, []);

  // Save theme to localStorage when it changes
  const updateEmailTheme = (newTheme: EmailTheme) => {
    setEmailTheme(newTheme);
    localStorage.setItem('mailshift-email-theme', newTheme);
  };

  // Get effective theme (resolve 'auto' to actual theme)
  const getEffectiveTheme = (): 'light' | 'dark' => {
    if (emailTheme === 'auto') {
      return systemTheme === 'dark' ? 'dark' : 'light';
    }
    return emailTheme;
  };

  // Toggle through themes: auto -> light -> dark -> auto
  const toggleTheme = () => {
    const currentEffective = getEffectiveTheme();
    if (emailTheme === 'auto') {
      updateEmailTheme(currentEffective === 'dark' ? 'light' : 'dark');
    } else if (emailTheme === 'light') {
      updateEmailTheme('dark');
    } else {
      updateEmailTheme('auto');
    }
  };

  return {
    emailTheme,
    effectiveTheme: getEffectiveTheme(),
    toggleTheme,
    updateEmailTheme
  };
}

export default function EmailViewer({ html, text, height = "100%" }: EmailViewerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const { emailTheme, effectiveTheme, toggleTheme } = useEmailTheme();

  // Generate smart CSS that adapts content to email theme
  const generateSmartEmailCSS = (isDark: boolean) => {
    return `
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
        
        /* Smart theme adaptation */
        body {
          margin: 0;
          padding: 16px;
          line-height: 1.6;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          background-color: ${isDark ? '#0f0f0f' : '#ffffff'} !important;
          color: ${isDark ? '#e5e5e5' : '#1a1a1a'} !important;
          transition: all 0.3s ease;
        }
        
        /* Smart text color adaptation */
        p, div, span, td, th, li, h1, h2, h3, h4, h5, h6 {
          color: ${isDark ? '#e5e5e5' : '#1a1a1a'} !important;
        }
        
        /* Smart background adaptation for content blocks */
        table, tr, td {
          background-color: ${isDark ? '#1a1a1a' : '#ffffff'} !important;
        }
        
        /* Handle nested backgrounds intelligently */
        [bgcolor], [style*="background"] {
          background-color: ${isDark ? '#262626' : '#f8f9fa'} !important;
        }
        
        /* Dark backgrounds in light mode, light backgrounds in dark mode */
        [bgcolor="#000000"], [bgcolor="#000"], [style*="background-color: #000"], [style*="background-color:#000"] {
          background-color: ${isDark ? '#0f0f0f' : '#f0f0f0'} !important;
          color: ${isDark ? '#e5e5e5' : '#1a1a1a'} !important;
        }
        
        [bgcolor="#ffffff"], [bgcolor="#fff"], [style*="background-color: #fff"], [style*="background-color:#fff"] {
          background-color: ${isDark ? '#1a1a1a' : '#ffffff'} !important;
          color: ${isDark ? '#e5e5e5' : '#1a1a1a'} !important;
        }
        
        /* Smart link colors */
        a {
          color: ${isDark ? '#60a5fa' : '#2563eb'} !important;
          text-decoration: underline;
        }
        
        a:hover {
          color: ${isDark ? '#93c5fd' : '#1d4ed8'} !important;
        }
        
        /* Handle buttons intelligently */
        [role="button"], .button, input[type="button"], input[type="submit"] {
          background-color: ${isDark ? '#3b82f6' : '#2563eb'} !important;
          color: #ffffff !important;
          border: 1px solid ${isDark ? '#2563eb' : '#1d4ed8'} !important;
        }
        
        /* Smart border colors */
        hr, [style*="border"] {
          border-color: ${isDark ? '#374151' : '#e5e7eb'} !important;
        }
        
        /* Ensure special characters and icons display properly */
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
          background: ${isDark ? '#374151' : '#f3f4f6'};
          padding: 2px 4px;
          border-radius: 3px;
          border: 1px solid ${isDark ? '#4b5563' : '#d1d5db'};
        }
        
        /* Handle quoted text */
        blockquote {
          border-left: 3px solid ${isDark ? '#4b5563' : '#d1d5db'} !important;
          margin: 0 0 16px 0;
          padding: 8px 0 8px 16px;
          background-color: ${isDark ? '#262626' : '#f8f9fa'} !important;
          color: ${isDark ? '#d1d5db' : '#6b7280'} !important;
        }
        
        /* Gmail quote styling */
        .gmail_quote {
          border-left: 3px solid ${isDark ? '#4b5563' : '#d1d5db'} !important;
          margin: 16px 0;
          padding: 8px 0 8px 16px;
          background-color: ${isDark ? '#1f2937' : '#f9fafb'} !important;
        }
        
        /* Handle images */
        img {
          max-width: 100% !important;
          height: auto !important;
          ${isDark ? 'filter: brightness(0.9) contrast(1.1);' : ''}
        }
        
        /* Selection styling */
        ::selection {
          background: ${isDark ? '#3b82f6' : '#bfdbfe'};
          color: ${isDark ? '#ffffff' : '#1e40af'};
        }
        
        /* Handle icon fonts and special symbols */
        @font-face {
          font-family: 'EmailIcons';
          src: local('Apple Symbols'), local('Segoe UI Symbol'), local('Noto Sans Symbols');
        }
        
        .icon-font {
          font-family: 'EmailIcons', system-ui, -apple-system, sans-serif;
        }
        
        /* Override inline styles that might conflict */
        [style*="color"] {
          color: ${isDark ? '#e5e5e5' : '#1a1a1a'} !important;
        }
        
        /* Preserve emphasis while adapting to theme */
        b, strong {
          color: ${isDark ? '#f3f4f6' : '#111827'} !important;
          font-weight: 600;
        }
        
        em, i {
          color: ${isDark ? '#d1d5db' : '#374151'} !important;
        }
        
        /* Code blocks */
        code, pre {
          background-color: ${isDark ? '#1f2937' : '#f3f4f6'} !important;
          color: ${isDark ? '#e5e7eb' : '#1f2937'} !important;
          border: 1px solid ${isDark ? '#374151' : '#d1d5db'} !important;
          border-radius: 4px;
          padding: 2px 4px;
        }
        
        pre {
          padding: 12px;
          white-space: pre-wrap;
          word-wrap: break-word;
        }
      </style>
    `;
  };

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    const isDark = effectiveTheme === 'dark';

    // Build comprehensive HTML wrapper with smart theme support
    const bodyHtml = html
      ? html
      : `<div style="padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,'Helvetica Neue',Arial,sans-serif;white-space:pre-wrap;">${escapeHtml(
          text
        )}</div>`;

    const smartStyles = generateSmartEmailCSS(isDark);

    const final = `<!doctype html><html><head>
      <base target="_blank">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      ${smartStyles}
    </head><body>${bodyHtml}</body></html>`;

    // Use srcdoc if available (clean and simple). Fallback to document.write.
    try {
      // Setting srcdoc avoids cross-origin issues for same-origin content
      iframe.srcdoc = final;
    } catch (e) {
      doc.open();
      doc.write(final);
      doc.close();
    }
  }, [html, text, effectiveTheme]);

  // Get theme button icon and label
  const getThemeButtonContent = () => {
    const baseClass = "h-4 w-4";
    
    switch (emailTheme) {
      case 'light':
        return {
          icon: <Icons.sun className={baseClass} />,
          label: 'Light Mode'
        };
      case 'dark':
        return {
          icon: <Icons.moon className={baseClass} />,
          label: 'Dark Mode'
        };
      case 'auto':
      default:
        return {
          icon: <Icons.laptop className={baseClass} />,
          label: 'Auto Mode'
        };
    }
  };

  const { icon, label } = getThemeButtonContent();

  return (
    <div className="relative">
      {/* Theme Toggle Button */}
      <div className="absolute top-4 right-4 z-10">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          className="bg-background/80 backdrop-blur-sm border shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2"
          title={`Current: ${label}. Click to toggle email theme.`}
        >
          {icon}
          <span className="hidden sm:inline text-xs font-medium">{label}</span>
        </Button>
      </div>
      
      {/* Email Content */}
      <iframe
        ref={iframeRef}
        title="Email content"
        sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin"
        style={{ 
          width: "100%", 
          height: typeof height === "number" ? `${height}px` : height, 
          border: "0",
          borderRadius: "8px",
          transition: "all 0.3s ease"
        }}
      />
    </div>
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
