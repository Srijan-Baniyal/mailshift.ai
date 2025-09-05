"use server";

import { db } from "@/database/client";
import { blogs } from "@/database/schema";
import { eq, sql } from "drizzle-orm";

export async function getBlogBySlugAction(slug: string) {
  try {
    // Convert slug back to potential heading format
    const potentialHeading = slug.replace(/-/g, ' ');
    
    // Search for blog with heading that matches the slug pattern
    const result = await db
      .select()
      .from(blogs)
      .where(
        sql`LOWER(REPLACE(${blogs.heading}, ' ', '-')) = ${slug.toLowerCase()}`
      )
      .limit(1);
    
    if (result.length === 0) {
      return {
        success: false,
        data: null,
        error: "Blog not found"
      };
    }

    return { 
      success: true, 
      data: result[0] 
    };
  } catch (error) {
    console.error("Database error:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
