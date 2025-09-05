CREATE TABLE "blogs" (
	"id" serial PRIMARY KEY NOT NULL,
	"heading" text NOT NULL,
	"excerpt" text,
	"date" timestamp with time zone DEFAULT now() NOT NULL,
	"header_image" text,
	"body" text NOT NULL,
	"author" text NOT NULL,
	"author_image" text
);
