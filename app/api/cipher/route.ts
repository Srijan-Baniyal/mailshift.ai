import { auth } from "@clerk/nextjs/server";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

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
    let { messages, model, system, prompt } = body || {};
    if (
      (!messages || !Array.isArray(messages) || messages.length === 0) &&
      typeof prompt === "string" &&
      prompt.trim().length > 0
    ) {
      messages = [{ role: "user", content: prompt }];
    }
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
    const selectedModel =
      typeof model === "string" && model.trim().length > 0
        ? openai(model)
        : openai("gpt-4o-mini");

    const systemPrompt =
      typeof system === "string" && system.trim().length > 0
        ? system
        : "You are a helpful AI assistant that supports text processing, Q&A, and conversation, and must always render math with double dollar signs (e.g., $$e^{ix} = cos(x) + isin(x)$$) so Streamdown displays it flawlessly.";
    const streaming = streamText({
      model: selectedModel,
      system: systemPrompt,
      messages: formattedMessages,
      maxOutputTokens: 1024,
    });
    return streaming.toTextStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
