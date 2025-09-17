import { getBlogBySlugAction } from "@/actions/blogs/GetBlogBySlug";
import Link from "next/link";
import { notFound } from "next/navigation";

interface BlogPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

export default async function BlogsBody({ params }: BlogPageProps) {
  const { slug: slugArray } = await params;
  const slug = slugArray.join('/');
  const blogResult = await getBlogBySlugAction(slug);

  if (!blogResult.success || !blogResult.data) {
    notFound();
  }

  const blog = blogResult.data;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link 
        href="/blogs" 
        className="text-blue-600 hover:text-blue-800 mb-6 inline-block"
      >
        ← Back to Blogs
      </Link>
      
      <article>
        <h1 className="text-4xl font-bold mb-4">{blog.heading}</h1>
        
        <div className="text-sm text-gray-600 mb-6">
          <span>By {blog.author}</span>
          <span className="mx-2">•</span>
          <span>{new Date(blog.date).toLocaleDateString()}</span>
        </div>
        
        {blog.excerpt && (
          <p className="text-lg text-gray-700 mb-8 italic border-l-4 border-gray-300 pl-4">
            {blog.excerpt}
          </p>
        )}
        
        <div className="prose prose-lg max-w-none">
          <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
            {blog.body}
          </div>
        </div>
      </article>
    </div>
  );
}