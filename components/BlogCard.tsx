import Link from "next/link";
import ImageKitImage from "./ImageKitImage";

interface BlogCardProps {
  id: number;
  title: string;
  excerpt: string | null;
  author: string;
  date: Date;
  headerImage: string;
  slug?: string;
  readTime?: number;
}

export default function BlogCard({
  id,
  title,
  excerpt,
  author,
  date,
  headerImage,
  slug,
  readTime = Math.ceil(Math.random() * 8 + 2),
}: BlogCardProps) {
  const blogSlug = slug || title.toLowerCase().replace(/\s+/g, "-");
  const blogUrl = `/blogs/${encodeURIComponent(blogSlug)}`;

  return (
    <article className="group bg-card border border-border rounded-xl overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-accent/30 max-w-sm">
      <div className="relative overflow-hidden h-56">
        <ImageKitImage
          src={headerImage}
          width={400}
          height={240}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

        <div className="absolute top-4 left-4">
          <div className="bg-background/95 backdrop-blur-sm border border-border rounded-lg px-3 py-1.5 shadow-sm">
            <time className="text-xs font-medium text-muted-foreground">
              {new Date(date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </time>
          </div>
        </div>

        <div className="absolute top-4 right-4">
          <div className="bg-accent/90 backdrop-blur-sm rounded-lg px-2.5 py-1 shadow-sm">
            <span className="text-xs font-medium text-accent-foreground">
              {readTime} min
            </span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-sm ring-2 ring-background">
              <span className="text-primary-foreground text-sm font-semibold">
                {author.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-accent rounded-full border-2 border-background"></div>
          </div>
          <div>
            <p className="text-sm font-medium text-card-foreground">{author}</p>
            <p className="text-xs text-muted-foreground">Author</p>
          </div>
        </div>

        <div className="space-y-2">
          <Link href={blogUrl} className="group/title">
            <h2 className="text-xl font-bold text-card-foreground group-hover/title:text-accent transition-colors duration-300 line-clamp-2 text-balance leading-tight">
              {title}
            </h2>
          </Link>

          {excerpt && (
            <p className="text-muted-foreground text-sm leading-relaxed line-clamp-3 text-pretty">
              {excerpt}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <Link
            href={blogUrl}
            className="inline-flex items-center gap-1.5 text-accent hover:text-accent/80 font-medium text-sm transition-all duration-200 group/link"
          >
            <span>Read article</span>
            <svg
              className="w-4 h-4 transition-transform duration-200 group-hover/link:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </Link>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
            <span>Article</span>
          </div>
        </div>
      </div>
    </article>
  );
}
