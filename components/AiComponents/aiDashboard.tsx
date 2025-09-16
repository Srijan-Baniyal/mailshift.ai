"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatResponse {
  result: string;
  usage?: any;
  providerMetadata?: any;
}

export default function AIDashboard() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const chatMutation = useMutation({
    mutationFn: async (currentMessages: Message[]): Promise<string> => {
      try {
        const response = await axios.post<ChatResponse>("/api/cipher", {
          messages: currentMessages,
        });
        return response.data.result;
      } catch (error: any) {
        if (axios.isAxiosError(error)) {
          const errorMessage = error.response?.data?.error || error.message;
          throw new Error(errorMessage);
        }
        throw new Error("An unexpected error occurred");
      }
    },
    onSuccess: (assistantContent) => {
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: assistantContent,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    },
    onError: (error) => {
      console.error("Chat error:", error);
      setMessages((prev) => prev.slice(0, -1));
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
    };
    const currentMessages = [...messages, userMessage];
    setMessages(currentMessages);
    setInput("");
    chatMutation.mutate(currentMessages);
  };

  return (
    <div className="space-y-4 p-4 max-w-4xl mx-auto">
      <div className="space-y-4 min-h-[300px] max-h-[500px] overflow-y-auto border rounded-lg p-4">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <p>Start a conversation with the AI assistant!</p>
            <p className="text-sm">
              Ask questions, request help, or just chat.
            </p>
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`p-4 rounded-lg ${
              message.role === "user"
                ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 ml-12"
                : "bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-800 mr-12"
            }`}
          >
            <div className="flex items-start space-x-2">
              <div
                className={`font-semibold text-sm ${
                  message.role === "user"
                    ? "text-blue-800 dark:text-blue-200"
                    : "text-gray-800 dark:text-gray-200"
                }`}
              >
                {message.role === "user" ? "You" : "AI Assistant"}
              </div>
            </div>
            <div
              className={`mt-2 whitespace-pre-wrap ${
                message.role === "user"
                  ? "text-blue-800 dark:text-blue-200"
                  : "text-gray-800 dark:text-gray-200"
              }`}
            >
              <Markdown remarkPlugins={[[remarkGfm, { singleTilde: false }]]}>
                {message.content}
              </Markdown>
            </div>
          </div>
        ))}

        {chatMutation.isPending && (
          <div className="bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-800 mr-12 p-4 rounded-lg">
            <div className="flex items-center space-x-2">
              <div className="font-semibold text-sm text-gray-800 dark:text-gray-200">
                AI Assistant
              </div>
              <div className="text-sm text-gray-500">typing...</div>
            </div>
            <div className="mt-2 flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div
                className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                style={{ animationDelay: "0.1s" }}
              ></div>
              <div
                className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                style={{ animationDelay: "0.2s" }}
              ></div>
            </div>
          </div>
        )}
      </div>

      {/* Error Display */}
      {chatMutation.error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-red-800 dark:text-red-200">
            Error: {(chatMutation.error as Error).message}
          </p>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            htmlFor="chat-input"
            className="block text-sm font-medium mb-2"
          >
            Message the AI Assistant:
          </label>
          <Textarea
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the AI assistant anything! Try: 'Hello!' or 'Tell me a joke' or 'Explain React'"
            className="min-h-24"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e as any);
              }
            }}
          />
          <p className="text-xs text-muted-foreground mt-1">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>

        <Button
          type="submit"
          disabled={!input.trim() || chatMutation.isPending}
          className="w-full"
        >
          {chatMutation.isPending ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
              <span>Sending...</span>
            </div>
          ) : (
            "Send Message"
          )}
        </Button>
      </form>
    </div>
  );
}
