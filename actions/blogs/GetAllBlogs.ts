"use server";

import { db } from "@/database/client";
import { blogs } from "@/database/schema";
import { asc } from "drizzle-orm";

export async function getAllBlogsAction() {
  try {
    const result = await db
      .select()
      .from(blogs)
      .orderBy(asc(blogs.date));
    
    return { 
      success: true, 
      data: result 
    };
  } catch (error) {
    console.error("Database error:", error);
    return {
      success: false,
      data: [],
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
