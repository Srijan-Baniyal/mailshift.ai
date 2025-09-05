import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const blogs = pgTable("blogs", {
  id: serial("id").primaryKey(),
  heading: text("heading").notNull(),
  excerpt: text("excerpt"),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  headerImage: text("header_image"),
  body: text("body").notNull(),
  author: text("author").notNull(),
  authorImage: text("author_image"),
});
