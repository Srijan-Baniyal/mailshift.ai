import { getAllBlogsAction } from "@/actions/blogs/GetAllBlogs";
import BlogCard from "@/components/BlogCard";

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
        <div className="min-h-screen dark:from-slate-900 dark:to-slate-800">
            <div className="p-8 max-w-6xl mx-auto">
                <div className="text-center mb-16">
                    <h1 className="text-5xl font-bold bg-clip-text text-transparent mb-4">
                        Our Blog
                    </h1>
                    <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                        Discover insights, tutorials, and stories from our team
                    </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {blogs.map((blog) => (
                        <BlogCard
                            key={blog.id}
                            id={blog.id}
                            title={blog.heading}
                            excerpt={blog.excerpt}
                            author={blog.author}
                            date={blog.date}
                            headerImage={blog.headerImage as string}
                            slug={blog.heading.toLowerCase().replace(/\s+/g, '-')}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}