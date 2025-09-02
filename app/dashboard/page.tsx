"use client";

import { SignOutButton, useClerk } from "@clerk/nextjs";
import { useMessagesWithMetadata, useFullMessage, useGmailStats } from "@/lib/queries";
import { useState } from "react";


function extractEmailBody(message: any) {
  const payload = message.payload;
  let body = "";
  const decodeBase64 = (str: string) => {
    try {
      const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '==='.slice((base64.length + 3) % 4);
      const binaryString = atob(padded);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return new TextDecoder('utf-8').decode(bytes);
    } catch (e) {
      try {
        const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '==='.slice((base64.length + 3) % 4);
        return atob(padded);
      } catch (e2) {
        return str;
      }
    }
  };
  const findBody = (part: any): { text: string, html: string } => {
    let textBody = "";
    let htmlBody = "";
    
    if (part.body && part.body.data) {
      const decoded = decodeBase64(part.body.data);
      if (part.mimeType === "text/plain") {
        textBody = decoded;
      } else if (part.mimeType === "text/html") {
        htmlBody = decoded;
      } else {
        textBody = decoded; 
      }
    }
    if (part.parts) {
      for (const subPart of part.parts) {
        const result = findBody(subPart);
        if (result.text && !textBody) textBody = result.text;
        if (result.html && !htmlBody) htmlBody = result.html;
      }
    }
    
    return { text: textBody, html: htmlBody };
  };
  
  const bodyResult = findBody(payload);
  body = bodyResult.text || bodyResult.html;
  
  return body || message.snippet || "No content available";
}
function extractHeaders(message: any) {
  const headers = message.payload?.headers || [];
  return {
    subject: headers.find((h: any) => h.name === "Subject")?.value || "No Subject",
    from: headers.find((h: any) => h.name === "From")?.value || "Unknown Sender",
    to: headers.find((h: any) => h.name === "To")?.value || "",
    date: headers.find((h: any) => h.name === "Date")?.value || "",
  };
}

export default function Dashboard() {
  const clerk = useClerk();
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const { data: stats, isLoading: statsLoading, error: statsError } = useGmailStats();
  const { data: messagesData, isLoading: messagesLoading, error: messagesError, refetch: refetchMessages } = useMessagesWithMetadata();
  const { data: selectedMessageData, isLoading: messageLoading, error: messageError } = useFullMessage(
    selectedMessageId || '',
    !!selectedMessageId
  );

  const handleGetEmails = () => {
    setSelectedMessageId(null);
    refetchMessages();
  };

  const handleGetFullMessage = (messageId: string) => {
    setSelectedMessageId(messageId);
  };
  const error = statsError?.message || messagesError?.message || messageError?.message || '';
  const gmailData = messagesData?.success ? messagesData.data : null;
  const selectedMessage = selectedMessageData?.success ? selectedMessageData.data : null;

  return (
    <>
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <p className="mb-6">Welcome, {clerk.user?.fullName}!</p>

      {statsLoading && (
        <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
          <p className="text-gray-600">Loading Gmail statistics...</p>
        </div>
      )}

      {statsError && (
        <div className="mb-6 p-4 bg-red-100 dark:bg-red-900 rounded-lg">
          <p className="text-red-600">Error loading stats: {statsError.message}</p>
        </div>
      )}

      {stats && (
        <div className="mb-6 space-y-4">
          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              📧 Gmail Inbox Statistics
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                Auto-refreshing
              </span>
            </h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">📧 {stats.inbox.totalMessages.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Total Messages</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">🧵 {stats.inbox.totalThreads.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Total Threads</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">🔔 {stats.inbox.unreadMessages.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Unread Messages</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">✅ {stats.inbox.readMessages.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Read Messages</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center">
                <div className="text-xl font-bold text-orange-500">📈 {stats.inbox.unreadPercentage}%</div>
                <div className="text-sm text-gray-600">Unread Percentage</div>
              </div>
              
              <div className="text-center">
                <div className="text-xl font-bold text-green-500">📈 {stats.inbox.readPercentage}%</div>
                <div className="text-sm text-gray-600">Read Percentage</div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-medium mb-2">📋 Label Information:</h3>
              <div className="text-sm space-y-1 text-gray-600">
                <div>Label ID: {stats.inbox.labelInfo.id}</div>
                <div>Label Name: {stats.inbox.labelInfo.name}</div>
                <div>Label Type: {stats.inbox.labelInfo.type}</div>
                <div>List Visibility: {stats.inbox.labelInfo.listVisibility}</div>
                <div>Message Visibility: {stats.inbox.labelInfo.messageVisibility}</div>
              </div>
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
            <h3 className="text-lg font-semibold mb-4">📁 Other Important Labels</h3>
            <div className="grid gap-3">
              {Object.entries(stats.otherLabels).map(([labelId, labelData]: [string, any]) => (
                <div key={labelId} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <div className="font-medium">{labelData.name}:</div>
                  <div className="text-sm text-gray-600">
                    {labelData.messagesTotal} messages ({labelData.messagesUnread} unread, {labelData.threadsTotal} threads)
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        onClick={handleGetEmails}
        disabled={messagesLoading}
        className="bg-blue-500 text-white px-4 py-2 rounded mb-4"
      >
        {messagesLoading ? "Loading..." : "Get Gmail Messages"}
      </button>

      {error && <p className="text-red-500">{error}</p>}

              {gmailData && (
          <div className="mt-4">
            <h3 className="text-lg font-semibold mb-4">Inbox ({gmailData.messages?.length || 0} messages)</h3>
            <div className="space-y-1">
              {gmailData.messages?.map((message: any) => (
                <div
                  key={message.id}
                  onClick={() => handleGetFullMessage(message.id)}
                  className="p-4 border-b hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                          {message.from.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                            {message.from.includes('<') 
                              ? message.from.split('<')[0].trim().replace(/"/g, '') 
                              : message.from}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 flex-shrink-0">
                          {message.date ? new Date(message.date).toLocaleDateString() : ''}
                        </div>
                      </div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1 truncate">
                        {message.subject}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 truncate">
                        {message.snippet}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {messageLoading && (
        <p className="text-blue-500 mt-4">Loading message...</p>
      )}

      {selectedMessage && (
        <div className="mt-6 border rounded-lg overflow-hidden">
          <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 border-b">
            <h3 className="text-lg font-semibold">Email Details</h3>
            <button
              onClick={() => setSelectedMessageId(null)}
              className="text-sm bg-gray-200 dark:bg-gray-600 px-3 py-1 rounded hover:bg-gray-300 dark:hover:bg-gray-500"
            >
              Close
            </button>
          </div>
          
          {(() => {
            const headers = extractHeaders(selectedMessage);
            const body = extractEmailBody(selectedMessage);
            
            return (
              <div className="p-4">

                <div className="mb-6 space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Subject:</label>
                    <div className="text-lg font-semibold">{headers.subject}</div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">From:</label>
                    <div>{headers.from}</div>
                  </div>
                  
                  {headers.to && (
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">To:</label>
                      <div>{headers.to}</div>
                    </div>
                  )}
                  
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Date:</label>
                    <div>{headers.date ? new Date(headers.date).toLocaleString() : 'Unknown'}</div>
                  </div>
                </div>
                

                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2 block">Message:</label>
                  <div className="border rounded p-4 max-h-96 overflow-auto bg-white dark:bg-gray-900">
                    {body.includes('<html') || body.includes('<div') ? (
                      <div 
                        dangerouslySetInnerHTML={{ __html: body }}
                        className="prose dark:prose-invert max-w-none"
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                        {body}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
      <br />
      <SignOutButton />
    </>
  );
}
