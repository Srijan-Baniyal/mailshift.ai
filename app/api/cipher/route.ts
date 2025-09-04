import { auth } from "@clerk/nextjs/server";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
});

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      console.log("❌ Unauthorized request - no userId");
      return new Response(
        JSON.stringify({
          error: "Unauthorized - Please sign in to use this service",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    const body = await request.json();
    const { messages } = body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messages are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    const formattedMessages = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    }));
    const { text, usage, providerMetadata } = await generateText({
      model: openai("gpt-4o-mini"),
      system:
        "You are a helpful AI assistant. You can help with various tasks including text processing, answering questions, and general conversation. Be friendly and informative.",
      messages: formattedMessages,
      maxOutputTokens: 1024,
    });
    return new Response(JSON.stringify({ result: text, usage, providerMetadata }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}