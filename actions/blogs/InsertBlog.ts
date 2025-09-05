"use server";

import { db } from "@/database/client";
import { blogs } from "@/database/schema";

export async function createBlogAction(formData: FormData) {
  try {
    const heading = formData.get("heading") as string;
    const body = formData.get("body") as string;
    const excerptInput = formData.get("excerpt") as string;
    if (!heading || !body) {
      throw new Error("Heading and body are required");
    }
    const excerpt =
      excerptInput?.trim() ||
      (body.length > 100 ? body.substring(0, 100) + "..." : body);
    const result = await db
      .insert(blogs)
      .values({
        heading: heading.trim(),
        body: body.trim(),
        author: "Srijan Baniyal",
        excerpt: excerpt,
        headerImage: "https://placehold.co/600x200",
        authorImage: "https://placehold.co/100x100",
      })
      .returning();
    return { success: true, data: result[0] };
  } catch (error) {
    console.error("Database error:", error);
    throw new Error(
      `Failed to create blog: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}
