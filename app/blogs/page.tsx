import { getAllBlogsAction } from "@/actions/blogs/GetAllBlogs";
import Link from "next/link";

export default async function Blogs(){
    const blogsResult = await getAllBlogsAction();
    
    if (!blogsResult.success) {
        return (
            <div className="p-8">
                <h1 className="text-2xl font-bold mb-4">Blogs</h1>
                <p className="text-red-500">Error loading blogs: {blogsResult.error}</p>
            </div>
        );
    }

    const blogs = blogsResult.data;

    if (blogs.length === 0) {
        return (
            <div className="p-8">
                <h1 className="text-2xl font-bold mb-4">Blogs</h1>
                <p className="text-gray-500">No blogs found.</p>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold mb-8">All Blogs</h1>
            
            {blogs.map((blog) => (
                <article key={blog.id} className="mb-12 border-b pb-8">
                    <Link href={`/blogs/${encodeURIComponent(blog.heading.toLowerCase().replace(/\s+/g, '-'))}`}>
                        <h2 className="text-2xl font-semibold mb-2 hover:text-blue-600 cursor-pointer transition-colors">
                            {blog.heading}
                        </h2>
                    </Link>
                    
                    <div className="text-sm text-gray-600 mb-4">
                        <span>By {blog.author}</span>
                        <span className="mx-2">•</span>
                        <span>{new Date(blog.date).toLocaleDateString()}</span>
                    </div>
                    
                    {blog.excerpt && (
                        <p className="text-gray-700 mb-4 italic">{blog.excerpt}</p>
                    )}
                </article>
            ))}
        </div>
    );
}